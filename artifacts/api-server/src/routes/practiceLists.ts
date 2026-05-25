import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, practiceListsTable, practiceListItemsTable, verbsTable } from "@workspace/db";
import {
  CreatePracticeListBody,
  DeletePracticeListParams,
  ListPracticeListVerbsParams,
  AddVerbToPracticeListParams,
  AddVerbToPracticeListBody,
  RemoveVerbFromPracticeListParams,
  ListPracticeListsResponse,
  ListPracticeListVerbsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/practice-lists", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const lists = await db
    .select()
    .from(practiceListsTable)
    .where(eq(practiceListsTable.userId, req.user.id))
    .orderBy(practiceListsTable.createdAt);

  res.json(ListPracticeListsResponse.parse(lists));
});

router.post("/practice-lists", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreatePracticeListBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [list] = await db
    .insert(practiceListsTable)
    .values({ userId: req.user.id, name: parsed.data.name })
    .returning();

  res.status(201).json(list);
});

router.delete("/practice-lists/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = DeletePracticeListParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [list] = await db
    .select()
    .from(practiceListsTable)
    .where(eq(practiceListsTable.id, parsed.data.id))
    .limit(1);

  if (!list) {
    res.status(404).json({ error: "Practice list not found" });
    return;
  }

  if (list.userId !== req.user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db
    .delete(practiceListsTable)
    .where(eq(practiceListsTable.id, parsed.data.id));

  res.status(204).send();
});

router.get("/practice-lists/:id/verbs", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = ListPracticeListVerbsParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [list] = await db
    .select()
    .from(practiceListsTable)
    .where(eq(practiceListsTable.id, parsed.data.id))
    .limit(1);

  if (!list) {
    res.status(404).json({ error: "Practice list not found" });
    return;
  }

  if (list.userId !== req.user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const verbs = await db
    .select({
      id: verbsTable.id,
      infinitivePlain: verbsTable.infinitivePlain,
      infinitive: verbsTable.infinitive,
      root: verbsTable.root,
      meaning: verbsTable.meaning,
      binyan: verbsTable.binyan,
    })
    .from(practiceListItemsTable)
    .innerJoin(verbsTable, eq(practiceListItemsTable.verbId, verbsTable.id))
    .where(eq(practiceListItemsTable.listId, parsed.data.id))
    .orderBy(verbsTable.infinitivePlain);

  res.json(ListPracticeListVerbsResponse.parse(verbs));
});

router.post("/practice-lists/:id/verbs", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const params = AddVerbToPracticeListParams.safeParse({ id: req.params.id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = AddVerbToPracticeListBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [list] = await db
    .select()
    .from(practiceListsTable)
    .where(eq(practiceListsTable.id, params.data.id))
    .limit(1);

  if (!list) {
    res.status(404).json({ error: "Practice list not found" });
    return;
  }

  if (list.userId !== req.user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [verb] = await db
    .select({ id: verbsTable.id })
    .from(verbsTable)
    .where(eq(verbsTable.id, body.data.verbId))
    .limit(1);

  if (!verb) {
    res.status(404).json({ error: "Verb not found" });
    return;
  }

  const [item] = await db
    .insert(practiceListItemsTable)
    .values({ listId: params.data.id, verbId: body.data.verbId })
    .onConflictDoNothing()
    .returning();

  if (!item) {
    const [existing] = await db
      .select()
      .from(practiceListItemsTable)
      .where(
        and(
          eq(practiceListItemsTable.listId, params.data.id),
          eq(practiceListItemsTable.verbId, body.data.verbId),
        ),
      )
      .limit(1);
    res.status(200).json({ ...existing, alreadyExists: true });
    return;
  }

  res.status(201).json(item);
});

router.delete(
  "/practice-lists/:listId/verbs/:verbId",
  async (req, res): Promise<void> => {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const parsed = RemoveVerbFromPracticeListParams.safeParse({
      listId: req.params.listId,
      verbId: req.params.verbId,
    });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const [list] = await db
      .select()
      .from(practiceListsTable)
      .where(eq(practiceListsTable.id, parsed.data.listId))
      .limit(1);

    if (!list) {
      res.status(404).json({ error: "Practice list not found" });
      return;
    }

    if (list.userId !== req.user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await db
      .delete(practiceListItemsTable)
      .where(
        and(
          eq(practiceListItemsTable.listId, parsed.data.listId),
          eq(practiceListItemsTable.verbId, parsed.data.verbId),
        ),
      );

    res.status(204).send();
  },
);

export default router;
