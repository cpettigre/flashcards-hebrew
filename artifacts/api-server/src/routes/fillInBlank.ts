import { Router, type IRouter } from "express";
import { eq, and, inArray, sql } from "drizzle-orm";
import { db, verbsTable, fillInBlankSentencesTable, practiceListItemsTable, practiceListsTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import { z } from "zod";
import type { Verb } from "@workspace/db";

const router: IRouter = Router();

const CONJUGATION_KEYS: Array<keyof Verb> = [
  "activePresentMs", "activePresentFs", "activePresentMp", "activePresentFp",
  "activePast1s", "activePast1p", "activePast2ms", "activePast2fs",
  "activePast2mp", "activePast2fp", "activePast3ms", "activePast3fs", "activePast3p",
  "activeFuture1s", "activeFuture1p", "activeFuture2ms", "activeFuture2fs",
  "activeFuture2mp", "activeFuture2fp", "activeFuture3ms", "activeFuture3fs",
  "activeFuture3mp", "activeFuture3fp",
  "imperativeMs", "imperativeFs", "imperativeMp", "imperativeFp",
  "passivePresentMs", "passivePresentFs", "passivePresentMp", "passivePresentFp",
  "passivePast1s", "passivePast1p", "passivePast2ms", "passivePast2fs",
  "passivePast2mp", "passivePast2fp", "passivePast3ms", "passivePast3fs", "passivePast3p",
  "passiveFuture1s", "passiveFuture1p", "passiveFuture2ms", "passiveFuture2fs",
  "passiveFuture2mp", "passiveFuture2fp", "passiveFuture3ms", "passiveFuture3fs",
  "passiveFuture3mp", "passiveFuture3fp",
];

const FORM_LABELS: Record<string, string> = {
  activePresentMs: "present · masc. sg.",
  activePresentFs: "present · fem. sg.",
  activePresentMp: "present · masc. pl.",
  activePresentFp: "present · fem. pl.",
  activePast1s: "past · 1st sg.",
  activePast1p: "past · 1st pl.",
  activePast2ms: "past · 2nd masc. sg.",
  activePast2fs: "past · 2nd fem. sg.",
  activePast2mp: "past · 2nd masc. pl.",
  activePast2fp: "past · 2nd fem. pl.",
  activePast3ms: "past · 3rd masc. sg.",
  activePast3fs: "past · 3rd fem. sg.",
  activePast3p: "past · 3rd pl.",
  activeFuture1s: "future · 1st sg.",
  activeFuture1p: "future · 1st pl.",
  activeFuture2ms: "future · 2nd masc. sg.",
  activeFuture2fs: "future · 2nd fem. sg.",
  activeFuture2mp: "future · 2nd masc. pl.",
  activeFuture2fp: "future · 2nd fem. pl.",
  activeFuture3ms: "future · 3rd masc. sg.",
  activeFuture3fs: "future · 3rd fem. sg.",
  activeFuture3mp: "future · 3rd masc. pl.",
  activeFuture3fp: "future · 3rd fem. pl.",
  imperativeMs: "imperative · masc. sg.",
  imperativeFs: "imperative · fem. sg.",
  imperativeMp: "imperative · masc. pl.",
  imperativeFp: "imperative · fem. pl.",
  passivePresentMs: "passive present · masc. sg.",
  passivePresentFs: "passive present · fem. sg.",
  passivePresentMp: "passive present · masc. pl.",
  passivePresentFp: "passive present · fem. pl.",
  passivePast1s: "passive past · 1st sg.",
  passivePast1p: "passive past · 1st pl.",
  passivePast2ms: "passive past · 2nd masc. sg.",
  passivePast2fs: "passive past · 2nd fem. sg.",
  passivePast2mp: "passive past · 2nd masc. pl.",
  passivePast2fp: "passive past · 2nd fem. pl.",
  passivePast3ms: "passive past · 3rd masc. sg.",
  passivePast3fs: "passive past · 3rd fem. sg.",
  passivePast3p: "passive past · 3rd pl.",
  passiveFuture1s: "passive future · 1st sg.",
  passiveFuture1p: "passive future · 1st pl.",
  passiveFuture2ms: "passive future · 2nd masc. sg.",
  passiveFuture2fs: "passive future · 2nd fem. sg.",
  passiveFuture2mp: "passive future · 2nd masc. pl.",
  passiveFuture2fp: "passive future · 2nd fem. pl.",
  passiveFuture3ms: "passive future · 3rd masc. sg.",
  passiveFuture3fs: "passive future · 3rd fem. sg.",
  passiveFuture3mp: "passive future · 3rd masc. pl.",
  passiveFuture3fp: "passive future · 3rd fem. pl.",
};

const QuerySchema = z.object({
  listId: z.coerce.number().int().positive().optional(),
  count: z.coerce.number().int().min(1).max(50).default(10),
});

async function generateSentence(
  verb: Verb,
  conjugationKey: string,
  answer: string,
): Promise<string> {
  const formLabel = FORM_LABELS[conjugationKey] ?? conjugationKey;
  const prompt = `You are helping a student learn Hebrew verb conjugations.

Write a short, natural Hebrew sentence (5–10 words) that uses the verb "${verb.infinitivePlain}" (meaning: "${verb.meaning}", root: ${verb.root}, binyan: ${verb.binyan}) in the form: ${formLabel} (${answer}).

Rules:
- Replace the conjugated verb in the sentence with exactly seven underscores: _______
- The sentence must read naturally without the blank — the surrounding words must make grammatical sense
- Use simple, everyday vocabulary
- Return ONLY the Hebrew sentence with the blank. No transliteration, no translation, no explanation.

Example output format: הוא _______ את הספר`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_completion_tokens: 100,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.8,
  });

  const sentence = response.choices[0]?.message?.content?.trim() ?? "";
  if (!sentence.includes("_______")) {
    return `הוא _______ (${verb.meaning})`;
  }
  return sentence;
}

function pickRandomConjugationKey(verb: Verb): { key: string; answer: string } | null {
  const available = CONJUGATION_KEYS.filter((k) => {
    const val = verb[k];
    return typeof val === "string" && val.length > 0;
  });
  if (available.length === 0) return null;
  const key = available[Math.floor(Math.random() * available.length)] as string;
  return { key, answer: verb[key as keyof Verb] as string };
}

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

  const { listId, count } = parsed.data;

  let verbIds: number[] | undefined;

  if (listId !== undefined) {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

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
    : await db
        .select()
        .from(verbsTable)
        .orderBy(sql`RANDOM()`)
        .limit(sampleSize);

  const shuffled = shuffleArray(allVerbs);

  const selectedPairs: Array<{ verb: Verb; key: string; answer: string }> = [];
  for (const verb of shuffled) {
    if (selectedPairs.length >= count) break;
    const pair = pickRandomConjugationKey(verb);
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
          sentence = `_______ — ${verb.meaning} [${FORM_LABELS[key] ?? key}]`;
        }
      }

      return {
        verbId: verb.id,
        root: verb.root,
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

export default router;
