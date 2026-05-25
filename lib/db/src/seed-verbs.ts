import { db, verbsTable } from "./index.js";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";
import { count } from "drizzle-orm";

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.split("\n").filter((l) => l.trim());
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h.trim()] = values[i] ?? "";
    });
    return row;
  });
}

function nullIfEmpty(s: string): string | null {
  return s && s.trim() !== "" ? s.trim() : null;
}

async function insertVerbs(): Promise<void> {
  const csvPath = resolve(
    process.cwd(),
    "attached_assets/Beginner_Verbs_(Merged)_-_beginner_pealim_merged_1779739061480.csv",
  );
  const content = readFileSync(csvPath, "utf-8");
  const rows = parseCSV(content);

  console.log(`Seeding ${rows.length} verbs...`);

  for (const row of rows) {
    if (!row["Infinitive Plain"]) continue;
    await db
      .insert(verbsTable)
      .values({
        infinitivePlain: row["Infinitive Plain"].trim(),
        infinitive: row["Infinitive"].trim(),
        root: row["Root"].trim(),
        meaning: row["Meaning"].trim(),
        binyan: row["Binyan"].trim(),

        activePresentMs: nullIfEmpty(row["Active Present Masculine Singular"]),
        activePresentFs: nullIfEmpty(row["Active Present Feminine Singular"]),
        activePresentMp: nullIfEmpty(row["Active Present Masculine Plural"]),
        activePresentFp: nullIfEmpty(row["Active Present Feminine Plural"]),

        activePast1s: nullIfEmpty(row["Active Past First Person Singular"]),
        activePast1p: nullIfEmpty(row["Active Past First Person Plural"]),
        activePast2ms: nullIfEmpty(row["Active Past Second Person Masculine Singular"]),
        activePast2fs: nullIfEmpty(row["Active Past Second Person Feminine Singular"]),
        activePast2mp: nullIfEmpty(row["Active Past Second Person Masculine Plural"]),
        activePast2fp: nullIfEmpty(row["Active Past Second Person Feminine Plural"]),
        activePast3ms: nullIfEmpty(row["Active Past Third Person Masculine Singular"]),
        activePast3fs: nullIfEmpty(row["Active Past Third Person Feminine Singular"]),
        activePast3p: nullIfEmpty(row["Active Past Third Person Plural"]),

        activeFuture1s: nullIfEmpty(row["Active Future First Person Singular"]),
        activeFuture1p: nullIfEmpty(row["Active Future First Person Plural"]),
        activeFuture2ms: nullIfEmpty(row["Active Future Second Person Masculine Singular"]),
        activeFuture2fs: nullIfEmpty(row["Active Future Second Person Feminine Singular"]),
        activeFuture2mp: nullIfEmpty(row["Active Future Second Person Masculine Plural"]),
        activeFuture2fp: nullIfEmpty(row["Active Future Second Person Feminine Plural"]),
        activeFuture3ms: nullIfEmpty(row["Active Future Third Person Masculine Singular"]),
        activeFuture3fs: nullIfEmpty(row["Active Future Third Person Feminine Singular"]),
        activeFuture3mp: nullIfEmpty(row["Active Future Third Person Masculine Plural"]),
        activeFuture3fp: nullIfEmpty(row["Active Future Third Person Feminine Plural"]),

        imperativeMs: nullIfEmpty(row["Imperative Masculine Singular"]),
        imperativeFs: nullIfEmpty(row["Imperative Feminine Singular"]),
        imperativeMp: nullIfEmpty(row["Imperative Masculine Plural"]),
        imperativeFp: nullIfEmpty(row["Imperative Feminine Plural"]),

        passivePresentMs: nullIfEmpty(row["Passive Present Masculine Singular"]),
        passivePresentFs: nullIfEmpty(row["Passive Present Feminine Singular"]),
        passivePresentMp: nullIfEmpty(row["Passive Present Masculine Plural"]),
        passivePresentFp: nullIfEmpty(row["Passive Present Feminine Plural"]),

        passivePast1s: nullIfEmpty(row["Passive Past First Person Singular"]),
        passivePast1p: nullIfEmpty(row["Passive Past First Person Plural"]),
        passivePast2ms: nullIfEmpty(row["Passive Past Second Person Masculine Singular"]),
        passivePast2fs: nullIfEmpty(row["Passive Past Second Person Feminine Singular"]),
        passivePast2mp: nullIfEmpty(row["Passive Past Second Person Masculine Plural"]),
        passivePast2fp: nullIfEmpty(row["Passive Past Second Person Feminine Plural"]),
        passivePast3ms: nullIfEmpty(row["Passive Past Third Person Masculine Singular"]),
        passivePast3fs: nullIfEmpty(row["Passive Past Third Person Feminine Singular"]),
        passivePast3p: nullIfEmpty(row["Passive Past Third Person Plural"]),

        passiveFuture1s: nullIfEmpty(row["Passive Future First Person Singular"]),
        passiveFuture1p: nullIfEmpty(row["Passive Future First Person Plural"]),
        passiveFuture2ms: nullIfEmpty(row["Passive Future Second Person Masculine Singular"]),
        passiveFuture2fs: nullIfEmpty(row["Passive Future Second Person Feminine Singular"]),
        passiveFuture2mp: nullIfEmpty(row["Passive Future Second Person Masculine Plural"]),
        passiveFuture2fp: nullIfEmpty(row["Passive Future Second Person Feminine Plural"]),
        passiveFuture3ms: nullIfEmpty(row["Passive Future Third Person Masculine Singular"]),
        passiveFuture3fs: nullIfEmpty(row["Passive Future Third Person Feminine Singular"]),
        passiveFuture3mp: nullIfEmpty(row["Passive Future Third Person Masculine Plural"]),
        passiveFuture3fp: nullIfEmpty(row["Passive Future Third Person Feminine Plural"]),
      });
  }

  console.log("Verb seed complete.");
}

export async function seedVerbsIfEmpty(): Promise<void> {
  const [{ value: verbCount }] = await db
    .select({ value: count() })
    .from(verbsTable);

  if (verbCount > 0) {
    return;
  }

  await insertVerbs();
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
  seedVerbsIfEmpty().then(() => {
    process.exit(0);
  }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
