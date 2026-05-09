import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, decksTable, cardsTable } from "@workspace/db";
import {
  CreateDeckBody,
  CreateCardBody,
  ListDecksResponse,
  ListDecksResponseItem,
  ListCardsResponse,
  ListCardsResponseItem,
  ListCardsParams,
  CreateCardParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/decks", async (req, res): Promise<void> => {
  const decks = await db
    .select({
      id: decksTable.id,
      name: decksTable.name,
      direction: decksTable.direction,
      userId: decksTable.userId,
      createdAt: decksTable.createdAt,
      cardCount: sql<number>`cast(count(${cardsTable.id}) as integer)`,
    })
    .from(decksTable)
    .leftJoin(cardsTable, eq(cardsTable.deckId, decksTable.id))
    .groupBy(decksTable.id)
    .orderBy(decksTable.createdAt);
  res.json(ListDecksResponse.parse(decks));
});

router.post("/decks", async (req, res): Promise<void> => {
  const parsed = CreateDeckBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, direction = "ltr" } = parsed.data;
  const [deck] = await db
    .insert(decksTable)
    .values({ name, direction })
    .returning();

  res.status(201).json(ListDecksResponseItem.parse({ ...deck, cardCount: 0 }));
});

router.get("/decks/:id/cards", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ListCardsParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const deck = await db
    .select()
    .from(decksTable)
    .where(eq(decksTable.id, params.data.id))
    .limit(1);

  if (!deck.length) {
    res.status(404).json({ error: "Deck not found" });
    return;
  }

  const cards = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.deckId, params.data.id))
    .orderBy(cardsTable.createdAt);

  res.json(ListCardsResponse.parse(cards));
});

router.post("/decks/:id/cards", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = CreateCardParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const deck = await db
    .select()
    .from(decksTable)
    .where(eq(decksTable.id, params.data.id))
    .limit(1);

  if (!deck.length) {
    res.status(404).json({ error: "Deck not found" });
    return;
  }

  const parsed = CreateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [card] = await db
    .insert(cardsTable)
    .values({ deckId: params.data.id, front: parsed.data.front, back: parsed.data.back })
    .returning();

  res.status(201).json(ListCardsResponseItem.parse(card));
});

export default router;
