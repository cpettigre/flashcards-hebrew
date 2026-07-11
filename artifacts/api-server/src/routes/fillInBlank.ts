import { Router, type IRouter } from "express";
import { eq, and, inArray, sql } from "drizzle-orm";
import { db, verbsTable, fillInBlankSentencesTable, practiceListItemsTable, practiceListsTable } from "@workspace/db";
import { z } from "zod";
import type { Verb } from "@workspace/db";
import {
  FORM_LABELS,
  BINYAN_LISTS,
  DEFAULT_TENSE_GROUPS,
  keysForTenses,
  generateSentence,
  generateSentenceFallback,
  generateTranslation,
  pickRandomConjugationKey,
} from "../lib/fillInBlank.js";

const router: IRouter = Router();

const QuerySchema = z.object({
  listId: z.coerce.number().int().positive().optional(),
  binyan: z.string().trim().min(1).optional(),
  tenses: z
    .string()
    .optional()
    .transform((v) =>
      v
        ? v
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined,
    ),
  count: z.coerce.number().int().min(1).max(50).default(10),
});

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

router.get("/fill-in-blank", async (req, res): Promise<void> => {
  const parsed = QuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { listId, binyan, tenses, count } = parsed.data;
  const isAuth = req.isAuthenticated();

  // ----- Logged-out users: restricted, DB-only path -----
  // They may only practise a binyan list (no "All verbs", no personal lists)
  // and only the default tenses. Sentences are served from the database and are
  // never generated on the fly.
  if (!isAuth) {
    if (listId !== undefined) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!binyan || !BINYAN_LISTS.includes(binyan)) {
      res.status(401).json({ error: "Sign in to practise all verbs" });
      return;
    }

    const requestedGroups =
      tenses && tenses.length > 0
        ? tenses.filter((t) => DEFAULT_TENSE_GROUPS.includes(t))
        : [];
    const effectiveGroups =
      requestedGroups.length > 0 ? requestedGroups : DEFAULT_TENSE_GROUPS;
    const allowedKeys = keysForTenses(effectiveGroups);

    const rows = await db
      .select({
        verb: verbsTable,
        conjugationKey: fillInBlankSentencesTable.conjugationKey,
        sentence: fillInBlankSentencesTable.sentence,
      })
      .from(fillInBlankSentencesTable)
      .innerJoin(verbsTable, eq(verbsTable.id, fillInBlankSentencesTable.verbId))
      .where(
        and(
          eq(verbsTable.binyan, binyan),
          inArray(
            fillInBlankSentencesTable.conjugationKey,
            Array.from(allowedKeys),
          ),
        ),
      )
      .orderBy(sql`RANDOM()`)
      .limit(count * 3);

    const seen = new Set<number>();
    const exercises: Array<{
      verbId: number;
      root: string;
      binyan: string;
      conjugationKey: string;
      formLabel: string;
      sentence: string;
      answer: string;
    }> = [];

    for (const row of rows) {
      if (exercises.length >= count) break;
      if (seen.has(row.verb.id)) continue;
      const answer = row.verb[row.conjugationKey as keyof Verb];
      if (typeof answer !== "string" || answer.length === 0) continue;
      seen.add(row.verb.id);
      exercises.push({
        verbId: row.verb.id,
        root: row.verb.root,
        infinitive: row.verb.infinitive,
        infinitivePlain: row.verb.infinitivePlain,
        binyan: row.verb.binyan,
        conjugationKey: row.conjugationKey,
        formLabel: FORM_LABELS[row.conjugationKey] ?? row.conjugationKey,
        sentence: row.sentence,
        answer,
      });
    }

    res.json(exercises);
    return;
  }

  // ----- Logged-in users: full access with generate-on-cache-miss -----
  const allowedKeys = keysForTenses(tenses);

  let verbIds: number[] | undefined;

  if (listId !== undefined) {
    const [list] = await db
      .select()
      .from(practiceListsTable)
      .where(eq(practiceListsTable.id, listId))
      .limit(1);

    if (!list) {
      res.status(404).json({ error: "Practice list not found" });
      return;
    }

    if (list.userId !== req.user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const items = await db
      .select({ verbId: practiceListItemsTable.verbId })
      .from(practiceListItemsTable)
      .where(eq(practiceListItemsTable.listId, listId));

    verbIds = items.map((i) => i.verbId);

    if (verbIds.length === 0) {
      res.json([]);
      return;
    }
  }

  const sampleSize = Math.min(count * 3, 100);
  const allVerbs = verbIds
    ? await db
        .select()
        .from(verbsTable)
        .where(inArray(verbsTable.id, verbIds))
    : binyan
      ? await db
          .select()
          .from(verbsTable)
          .where(eq(verbsTable.binyan, binyan))
          .orderBy(sql`RANDOM()`)
          .limit(sampleSize)
      : await db
          .select()
          .from(verbsTable)
          .orderBy(sql`RANDOM()`)
          .limit(sampleSize);

  const shuffled = shuffleArray(allVerbs);

  const selectedPairs: Array<{ verb: Verb; key: string; answer: string }> = [];
  for (const verb of shuffled) {
    if (selectedPairs.length >= count) break;
    const pair = pickRandomConjugationKey(verb, allowedKeys);
    if (pair) selectedPairs.push({ verb, key: pair.key, answer: pair.answer });
  }

  const cachedRows = await db
    .select()
    .from(fillInBlankSentencesTable)
    .where(
      selectedPairs.length > 0
        ? inArray(
            fillInBlankSentencesTable.verbId,
            selectedPairs.map((p) => p.verb.id),
          )
        : eq(fillInBlankSentencesTable.verbId, -1),
    );

  const cacheMap = new Map(
    cachedRows.map((r) => [`${r.verbId}:${r.conjugationKey}`, r.sentence]),
  );

  const exercises = await Promise.all(
    selectedPairs.map(async ({ verb, key, answer }) => {
      const cacheKey = `${verb.id}:${key}`;
      let sentence = cacheMap.get(cacheKey);

      if (!sentence) {
        try {
          sentence = await generateSentence(verb, key, answer);
          await db
            .insert(fillInBlankSentencesTable)
            .values({ verbId: verb.id, conjugationKey: key, sentence })
            .onConflictDoNothing();
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error("OpenAI sentence generation failed:", message);
          // Retry once with a simpler prompt
          try {
            sentence = await generateSentenceFallback(verb, answer);
          } catch {
            sentence = `_______ — ${verb.meaning} [${FORM_LABELS[key] ?? key}]`;
          }
        }
      }

      return {
        verbId: verb.id,
        root: verb.root,
        infinitive: verb.infinitive,
        infinitivePlain: verb.infinitivePlain,
        binyan: verb.binyan,
        conjugationKey: key,
        formLabel: FORM_LABELS[key] ?? key,
        sentence,
        answer,
      };
    }),
  );

  res.json(exercises);
});

const TranslationQuerySchema = z.object({
  verbId: z.coerce.number().int().positive(),
  conjugationKey: z.string().trim().min(1),
});

router.get("/fill-in-blank/translation", async (req, res): Promise<void> => {
  const parsed = TranslationQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { verbId, conjugationKey } = parsed.data;

  const [row] = await db
    .select()
    .from(fillInBlankSentencesTable)
    .where(
      and(
        eq(fillInBlankSentencesTable.verbId, verbId),
        eq(fillInBlankSentencesTable.conjugationKey, conjugationKey),
      ),
    )
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Sentence not found" });
    return;
  }

  if (row.translation) {
    res.json({ translation: row.translation });
    return;
  }

  try {
    const translation = await generateTranslation(row.sentence);
    await db
      .update(fillInBlankSentencesTable)
      .set({ translation })
      .where(eq(fillInBlankSentencesTable.id, row.id));
    res.json({ translation });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Translation generation failed:", message);
    res.status(500).json({ error: "Failed to generate translation" });
  }
});

export default router;
