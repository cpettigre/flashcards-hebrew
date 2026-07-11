import { openai } from "@workspace/integrations-openai-ai-server";
import type { Verb } from "@workspace/db";

export const CONJUGATION_KEYS: Array<keyof Verb> = [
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

export const FORM_LABELS: Record<string, string> = {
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

export const TENSE_GROUPS: Record<string, (key: string) => boolean> = {
  present: (k) => k.startsWith("activePresent"),
  past: (k) => k.startsWith("activePast"),
  future: (k) => k.startsWith("activeFuture"),
  imperative: (k) => k.startsWith("imperative"),
  passivePresent: (k) => k.startsWith("passivePresent"),
  passivePast: (k) => k.startsWith("passivePast"),
  passiveFuture: (k) => k.startsWith("passiveFuture"),
};

// Tenses available to everyone (including logged-out users).
export const DEFAULT_TENSE_GROUPS = ["present", "past", "future", "imperative"];

// Binyanim exposed as default practice lists.
export const BINYAN_LISTS = ["PA'AL", "PI'EL", "HIF'IL", "HITPA'EL", "NIF'AL"];

export function keysForTenses(tenses: string[] | undefined): Set<string> {
  const groups =
    tenses && tenses.length > 0
      ? tenses.filter((t) => t in TENSE_GROUPS)
      : Object.keys(TENSE_GROUPS);
  const allowed = new Set<string>();
  for (const key of CONJUGATION_KEYS as string[]) {
    if (groups.some((g) => TENSE_GROUPS[g](key))) allowed.add(key);
  }
  return allowed;
}

export function groupForKey(key: string): string | null {
  for (const [group, matches] of Object.entries(TENSE_GROUPS)) {
    if (matches(key)) return group;
  }
  return null;
}

export async function generateSentence(
  verb: Verb,
  conjugationKey: string,
  answer: string,
): Promise<string> {
  const formLabel = FORM_LABELS[conjugationKey] ?? conjugationKey;

  const prompt = `You are helping a student learn Hebrew verb conjugations.

Write a short, natural Hebrew sentence (4–8 words) that uses the Hebrew verb meaning "${verb.meaning}" (root: ${verb.root}, binyan: ${verb.binyan}) conjugated as: ${formLabel} — the answer form is: ${answer}.

Rules:
- The sentence MUST contain the exact Hebrew string "_______" (seven underscores) as a placeholder for the conjugated verb
- Build the sentence so ${answer} fits naturally in place of _______
- Use simple, everyday vocabulary
- Return ONLY the Hebrew sentence with _______. Nothing else — no English, no vowel guides, no explanation.

Example: הוא _______ את הספר`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 512,
    reasoning_effort: "minimal",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = response.choices[0]?.message?.content?.trim() ?? "";
  // Accept any run of 3+ underscores and normalise to exactly 7
  const normalised = raw.replace(/_{3,}/g, "_______");
  if (!normalised.includes("_______")) {
    throw new Error(`Model returned sentence without blank: ${raw}`);
  }
  return normalised;
}

export async function generateTranslation(sentence: string): Promise<string> {
  const withoutBlank = sentence.replace("_______", "___");
  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 128,
    reasoning_effort: "minimal",
    messages: [{
      role: "user",
      content: `Translate this Hebrew sentence into natural English. The ___ represents a missing verb — keep it as ___ in your translation. Return ONLY the English translation, nothing else.\n\nHebrew: ${withoutBlank}`,
    }],
  });
  return response.choices[0]?.message?.content?.trim() ?? "";
}

export async function generateSentenceFallback(
  verb: Verb,
  answer: string,
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 512,
    reasoning_effort: "minimal",
    messages: [{
      role: "user",
      content: `Write one short Hebrew sentence (4–6 words) where the word "${answer}" is replaced by "_______". Return ONLY the Hebrew sentence with _______.`,
    }],
  });
  const raw = response.choices[0]?.message?.content?.trim() ?? "";
  const normalised = raw.replace(/_{3,}/g, "_______");
  if (!normalised.includes("_______")) throw new Error("no blank in fallback");
  return normalised;
}

export function pickRandomConjugationKey(
  verb: Verb,
  allowedKeys: Set<string>,
): { key: string; answer: string } | null {
  const available = CONJUGATION_KEYS.filter((k) => {
    if (!allowedKeys.has(k as string)) return false;
    const val = verb[k];
    return typeof val === "string" && val.length > 0;
  });
  if (available.length === 0) return null;
  const key = available[Math.floor(Math.random() * available.length)] as string;
  return { key, answer: verb[key as keyof Verb] as string };
}

export function firstAvailableKeyInGroup(
  verb: Verb,
  group: string,
): { key: string; answer: string } | null {
  const matches = TENSE_GROUPS[group];
  if (!matches) return null;
  for (const k of CONJUGATION_KEYS) {
    if (!matches(k as string)) continue;
    const val = verb[k];
    if (typeof val === "string" && val.length > 0) {
      return { key: k as string, answer: val };
    }
  }
  return null;
}
