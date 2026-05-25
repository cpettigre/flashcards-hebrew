import { Router, type IRouter } from "express";
import { ilike, or, eq, and, count } from "drizzle-orm";
import { db, verbsTable } from "@workspace/db";
import {
  ListVerbsQueryParams,
  GetVerbParams,
  ListVerbsResponse,
  GetVerbResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/verbs", async (req, res): Promise<void> => {
  const parsed = ListVerbsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, binyan, page, pageSize } = parsed.data;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(verbsTable.meaning, `%${search}%`),
        ilike(verbsTable.infinitivePlain, `%${search}%`),
        ilike(verbsTable.infinitive, `%${search}%`),
      ),
    );
  }
  if (binyan) {
    conditions.push(eq(verbsTable.binyan, binyan));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalResult, items] = await Promise.all([
    db
      .select({ count: count() })
      .from(verbsTable)
      .where(whereClause),
    db
      .select({
        id: verbsTable.id,
        infinitivePlain: verbsTable.infinitivePlain,
        infinitive: verbsTable.infinitive,
        root: verbsTable.root,
        meaning: verbsTable.meaning,
        binyan: verbsTable.binyan,
      })
      .from(verbsTable)
      .where(whereClause)
      .orderBy(verbsTable.infinitivePlain)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const total = totalResult[0]?.count ?? 0;

  res.json(
    ListVerbsResponse.parse({
      items,
      total,
      page,
      pageSize,
    }),
  );
});

router.get("/verbs/:id", async (req, res): Promise<void> => {
  const parsed = GetVerbParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [verb] = await db
    .select()
    .from(verbsTable)
    .where(eq(verbsTable.id, parsed.data.id))
    .limit(1);

  if (!verb) {
    res.status(404).json({ error: "Verb not found" });
    return;
  }

  res.json(GetVerbResponse.parse(verb));
});

export default router;
