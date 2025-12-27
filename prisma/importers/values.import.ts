import { PrismaClient } from "@prisma/client";
import * as fs from "node:fs";
import { parse } from "csv-parse/sync";

type Row = Record<string, string>;

const DELIM = ";";

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}

function normStr(v?: string) {
  if (v == null) return "";
  return String(v).trim();
}

function toInt(v?: string, fallback?: number) {
  if (v == null) return fallback;
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? n : fallback;
}

function toFloatOrNull(v?: string) {
  if (v == null) return null;
  const s = String(v).trim();
  if (s === "") return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function toJsonOrNull(v?: string) {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    console.warn(`⚠️ values: JSON non valido in data: "${s.slice(0, 80)}..."`);
    return null;
  }
}

/**
 * Importa values.csv in value_defs.
 * - ValueDef.legacyId = id legacy (INT)  <-- fondamentale per clinical_values
 * - ValueDef.code rimane string (qui: legacyId come string) per compatibilità con unique [itemDefId, code]
 */
export async function importValues(
  prisma: PrismaClient,
  legacyItemIdToItemDefId: Map<number, number>
) {
  const csvPath = "./resources/db-csv/values.csv";
  console.log(`🧷 Import values da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, "utf8");
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  let imported = 0;
  let skipped = 0;

  for (const r of rows) {
    const legacyId = toInt(pick(r, "id"));
    const legacyItemId = toInt(pick(r, "item_id"));

    if (!legacyId || !legacyItemId) {
      skipped++;
      continue;
    }

    const itemDefId = legacyItemIdToItemDefId.get(legacyItemId);
    if (!itemDefId) {
      skipped++;
      console.warn(
        `⚠️ values: item legacy id=${legacyItemId} non trovato (value legacy id=${legacyId})`
      );
      continue;
    }

    const code = String(legacyId); // ok tenerlo così
    const label = normStr(pick(r, "label"));
    const seq = toInt(pick(r, "seq"), 0) ?? 0;
    const type = normStr(pick(r, "type")) || "unknown";

    const min = toFloatOrNull(pick(r, "min"));
    const max = toFloatOrNull(pick(r, "max"));
    const interval = toFloatOrNull(pick(r, "interval"));
    const dataJson = toJsonOrNull(pick(r, "data"));

    await prisma.valueDef.upsert({
      where: {
        itemDefId_code: { itemDefId, code },
      },
      create: {
        itemDefId,
        legacyId, // <--- NEW
        code,
        label,
        seq,
        type,
        min,
        max,
        interval,
        dataJson,
      },
      update: {
        legacyId, // <--- NEW (così si riallinea sempre)
        label,
        seq,
        type,
        min,
        max,
        interval,
        dataJson,
      },
    });

    imported++;
  }

  console.log(`✅ Values importate: ${imported}/${rows.length} (skipped=${skipped})`);
}
