import { Router, type IRouter } from "express";
import { eq, or, isNull, sql } from "drizzle-orm";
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
import type { Request } from "express";
import type { Deck } from "@workspace/db";

const router: IRouter = Router();

function canAccessDeck(deck: Deck, req: Request): boolean {
  if (deck.userId === null) return true;
  return req.isAuthenticated() && req.user.id === deck.userId;
}

router.get("/decks", async (req, res): Promise<void> => {
  const userId = req.isAuthenticated() ? req.user.id : null;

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
    .where(
      userId
        ? or(eq(decksTable.userId, userId), isNull(decksTable.userId))
        : isNull(decksTable.userId),
    )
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
  const userId = req.isAuthenticated() ? req.user.id : null;
  const [deck] = await db
    .insert(decksTable)
    .values({ name, direction, userId: userId ?? undefined })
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

  const [deck] = await db
    .select()
    .from(decksTable)
    .where(eq(decksTable.id, params.data.id))
    .limit(1);

  if (!deck) {
    res.status(404).json({ error: "Deck not found" });
    return;
  }

  if (!canAccessDeck(deck, req)) {
    res.status(403).json({ error: "Forbidden" });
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

  const [deck] = await db
    .select()
    .from(decksTable)
    .where(eq(decksTable.id, params.data.id))
    .limit(1);

  if (!deck) {
    res.status(404).json({ error: "Deck not found" });
    return;
  }

  if (!canAccessDeck(deck, req)) {
    res.status(403).json({ error: "Forbidden" });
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
