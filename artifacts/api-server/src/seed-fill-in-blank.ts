import { inArray } from "drizzle-orm";
import { db, verbsTable, fillInBlankSentencesTable } from "@workspace/db";
import type { Verb } from "@workspace/db";
import { logger } from "./lib/logger";
import {
  BINYAN_LISTS,
  DEFAULT_TENSE_GROUPS,
  groupForKey,
  firstAvailableKeyInGroup,
  generateSentence,
} from "./lib/fillInBlank.js";

const CONCURRENCY = 5;

interface SeedTask {
  verb: Verb;
  key: string;
  answer: string;
}

/**
 * Ensures every binyan-list verb has at least one cached fill-in-the-blank
 * sentence for each default tense group (present, past, future, imperative).
 *
 * Logged-out users are served exclusively from this cache, so it must be
 * populated ahead of time rather than generated on demand. The function is
 * idempotent: it reuses whatever is already cached and only generates the gaps.
 */
export async function seedFillInBlankDefaults(): Promise<void> {
  const verbs = await db
    .select()
    .from(verbsTable)
    .where(inArray(verbsTable.binyan, BINYAN_LISTS));

  const existing = await db
    .select({
      verbId: fillInBlankSentencesTable.verbId,
      conjugationKey: fillInBlankSentencesTable.conjugationKey,
    })
    .from(fillInBlankSentencesTable);

  // Track which (verbId, tenseGroup) combinations already have a cached sentence.
  const coveredGroups = new Set<string>();
  for (const row of existing) {
    const group = groupForKey(row.conjugationKey);
    if (group && DEFAULT_TENSE_GROUPS.includes(group)) {
      coveredGroups.add(`${row.verbId}:${group}`);
    }
  }

  const tasks: SeedTask[] = [];
  for (const verb of verbs) {
    for (const group of DEFAULT_TENSE_GROUPS) {
      if (coveredGroups.has(`${verb.id}:${group}`)) continue;
      const pick = firstAvailableKeyInGroup(verb, group);
      if (pick) tasks.push({ verb, key: pick.key, answer: pick.answer });
    }
  }

  if (tasks.length === 0) {
    logger.info("Fill-in-blank defaults already seeded, skipping");
    return;
  }

  logger.info(
    { pending: tasks.length },
    "Seeding fill-in-blank default sentences in background...",
  );

  let done = 0;
  let failed = 0;
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < tasks.length) {
      const task = tasks[cursor++];
      try {
        const sentence = await generateSentence(task.verb, task.key, task.answer);
        await db
          .insert(fillInBlankSentencesTable)
          .values({
            verbId: task.verb.id,
            conjugationKey: task.key,
            sentence,
          })
          .onConflictDoNothing();
        done++;
      } catch (err) {
        failed++;
        const message = err instanceof Error ? err.message : String(err);
        logger.warn(
          { verbId: task.verb.id, key: task.key, err: message },
          "Fill-in-blank seed generation failed",
        );
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, tasks.length) }, () => worker()),
  );

  logger.info(
    { generated: done, failed },
    "Fill-in-blank default seeding complete",
  );
}
