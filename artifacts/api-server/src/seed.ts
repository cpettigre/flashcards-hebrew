import { db, decksTable, cardsTable } from "@workspace/db";
import { count } from "drizzle-orm";
import { logger } from "./lib/logger";
import { seedVerbsIfEmpty } from "./seed-verbs.js";
import { seedFillInBlankDefaults } from "./seed-fill-in-blank.js";

const hebrewDeck = {
  name: "Hebrew Essentials",
  direction: "rtl" as const,
};

const hebrewCards = [
  { front: "שָׁלוֹם", back: "Peace / Hello / Goodbye" },
  { front: "תּוֹדָה", back: "Thank you" },
  { front: "בְּבַקָּשָׁה", back: "Please / You're welcome" },
  { front: "כֵּן", back: "Yes" },
  { front: "לֹא", back: "No" },
  { front: "מַה שְּׁלוֹמְךָ", back: "How are you? (to a male)" },
  { front: "בֹּקֶר טוֹב", back: "Good morning" },
  { front: "לַיְלָה טוֹב", back: "Good night" },
  { front: "אֲנִי לוֹמֵד עִבְרִית", back: "I am learning Hebrew" },
  { front: "מַה שִּׁמְךָ", back: "What is your name? (to a male)" },
];

export async function seedIfEmpty(): Promise<void> {
  const [{ value: deckCount }] = await db
    .select({ value: count() })
    .from(decksTable);

  if (deckCount === 0) {
    logger.info("Seeding sample Hebrew deck...");

    const [deck] = await db
      .insert(decksTable)
      .values(hebrewDeck)
      .returning();

    await db.insert(cardsTable).values(
      hebrewCards.map((card) => ({ ...card, deckId: deck.id }))
    );

    logger.info({ deckId: deck.id, cards: hebrewCards.length }, "Deck seed complete");
  } else {
    logger.info("Deck data already present, skipping deck seed");
  }

  await seedVerbsIfEmpty();
  logger.info("Seed finished");

  // Populate default fill-in-the-blank sentences in the background so the
  // server is available immediately and logged-out users can be served from
  // the DB. Fire-and-forget: it may take a couple of minutes on first run.
  void seedFillInBlankDefaults().catch((err) => {
    logger.error({ err }, "Fill-in-blank seeding failed");
  });
}
