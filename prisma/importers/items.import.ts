import { PrismaClient } from "@prisma/client";
import * as fs from "node:fs";
import { parse } from "csv-parse/sync";

type Row = Record<string, string>;

const DELIM = ";";

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}

function toInt(v?: string, fallback?: number) {
  if (v == null) return fallback;
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? n : fallback;
}

function normStr(v?: string) {
  if (v == null) return "";
  return String(v).trim();
}

/**
 * Importa items.csv in item_defs, usando:
 * - TemplateVersion: legacy-2019
 * - ItemDef.code: string(id legacy)
 * - parentId: risolto in seconda passata (item_id = parent legacy id)
 */
export async function importItems(prisma: PrismaClient) {
  const csvPath = "./resources/db-csv/items.csv";
  console.log(`🧩 Import items da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, "utf8");
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  // 1) TemplateVersion legacy
  const tv = await prisma.templateVersion.upsert({
    where: { name: "legacy-2019" },
    create: { name: "legacy-2019" },
    update: {},
  });

  // 2) Prima passata: upsert item senza parentId (null)
  //    (così siamo sicuri che esistano tutti prima di risolvere i parent)
  const legacyIdToItemDefId = new Map<number, number>();

  for (const r of rows) {
    const legacyId = toInt(pick(r, "id"));
    if (!legacyId) continue;

    const code = String(legacyId);
    const label = normStr(pick(r, "label"));
    const seq = toInt(pick(r, "seq"), 0) ?? 0;

    const item = await prisma.itemDef.upsert({
      where: {
        templateVersionId_code: { templateVersionId: tv.id, code },
      },
      create: {
        templateVersionId: tv.id,
        code,
        label,
        seq,
        parentId: null, // risolvo dopo
      },
      update: {
        label,
        seq,
        // NON tocco parentId qui
      },
      select: { id: true },
    });

    legacyIdToItemDefId.set(legacyId, item.id);
  }

  // 3) Seconda passata: risolvo parentId
  //    parent legacy id è in item_id (0 => top-level)
  let updatedParents = 0;

  for (const r of rows) {
    const legacyId = toInt(pick(r, "id"));
    if (!legacyId) continue;

    const parentLegacy = toInt(pick(r, "item_id"), 0) ?? 0;

    const selfId = legacyIdToItemDefId.get(legacyId);
    if (!selfId) continue;

    let parentId: number | null = null;
    if (parentLegacy && parentLegacy !== 0) {
      parentId = legacyIdToItemDefId.get(parentLegacy) ?? null;
      // se manca, lasciamo null (ma ti loggo)
      if (!parentId) {
        console.warn(
          `⚠️ items: parent legacy id=${parentLegacy} non trovato per item legacy id=${legacyId}`
        );
      }
    }

    await prisma.itemDef.update({
      where: { id: selfId },
      data: { parentId },
    });
    updatedParents++;
  }

  console.log(
    `✅ Items importati: ${legacyIdToItemDefId.size}/${rows.length} (parent risolti=${updatedParents})`
  );

  // utile per values.import.ts
  return { templateVersionId: tv.id, legacyIdToItemDefId };
}
