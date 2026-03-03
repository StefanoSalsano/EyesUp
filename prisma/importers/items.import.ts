import { PrismaClient, EyeScope } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';

type Row = Record<string, string>;
const DELIM = ';';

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
  if (v == null) return '';
  return String(v).trim();
}

/**
 * Legacy mapping:
 * - items.eye: "single" | "double" | ""  -> ItemDef.eyeScope
 *   - single => EyeScope.single (un solo valore "per entrambi"/none)
 *   - double => EyeScope.double (due valori: left/right)
 *   - ""     => default EyeScope.single (in legacy spesso vuoto su father)
 */
function mapEyeScope(eyeRaw: string | undefined, legacyId: number): EyeScope {
  const s = normStr(eyeRaw).toLowerCase();

  if (s === '' || s === 'single') return EyeScope.single;
  if (s === 'double') return EyeScope.double;

  // se mai dovesse comparire un valore nuovo nel CSV, lo vediamo subito
  console.warn(`⚠️ items: eye="${eyeRaw}" non previsto per legacy id=${legacyId}. Default => single`);
  return EyeScope.single;
}

/**
 * Importa items.csv in item_defs, usando:
 * - TemplateVersion: legacy-2019
 * - ItemDef.code: string(id legacy)
 * - parentId: risolto in seconda passata (item_id = parent legacy id)
 * - ItemDef.eyeScope: mappato da items.eye (single/double)
 */
export async function importItems(prisma: PrismaClient) {
  const csvPath = './resources/db-csv/items.csv';
  console.log(`🧩 Import items da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, 'utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  // 1) TemplateVersion legacy
  const tv = await prisma.templateVersion.upsert({
    where: { name: 'legacy-2019' },
    create: { name: 'legacy-2019' },
    update: {},
  });

  // 2) Prima passata: upsert item senza parentId (null)
  const legacyIdToItemDefId = new Map<number, number>();

  for (const r of rows) {
    const legacyId = toInt(pick(r, 'id'));
    if (!legacyId) continue;

    const code = String(legacyId);
    const label = normStr(pick(r, 'label'));
    const seq = toInt(pick(r, 'seq'), 0) ?? 0;

    const eyeScope = mapEyeScope(pick(r, 'eye'), legacyId);
    let type = normStr(pick(r, 'type')) || 'unknown';

    // OVERRIDE per richiesta specifica: "TE E PACHIMETRIA" deve essere "input"
    // anche se nel CSV è "picker,integer(3)"
    if (label === 'TE E PACHIMETRIA') {
      type = 'input';
    }

    const item = await prisma.itemDef.upsert({
      where: {
        templateVersionId_code: { templateVersionId: tv.id, code },
      },
      create: {
        templateVersionId: tv.id,
        code,
        label,
        seq,
        eyeScope,
        parentId: null, // risolvo dopo
        type,
      },
      update: {
        label,
        seq,
        eyeScope,
        type,
        // NON tocco parentId qui
      },
      select: { id: true },
    });

    legacyIdToItemDefId.set(legacyId, item.id);
  }

  // 3) Seconda passata: risolvo parentId (item_id = parent legacy id, 0 => top-level)
  let updatedParents = 0;

  for (const r of rows) {
    const legacyId = toInt(pick(r, 'id'));
    if (!legacyId) continue;

    const parentLegacy = toInt(pick(r, 'item_id'), 0) ?? 0;

    const selfId = legacyIdToItemDefId.get(legacyId);
    if (!selfId) continue;

    let parentId: number | null = null;
    if (parentLegacy && parentLegacy !== 0) {
      parentId = legacyIdToItemDefId.get(parentLegacy) ?? null;
      if (!parentId) {
        console.warn(`⚠️ items: parent legacy id=${parentLegacy} non trovato per item legacy id=${legacyId}`);
      }
    }

    await prisma.itemDef.update({
      where: { id: selfId },
      data: { parentId },
    });
    updatedParents++;
  }

  console.log(
    `✅ Items importati: ${legacyIdToItemDefId.size}/${rows.length} (parent risolti=${updatedParents})`,
  );

  return { templateVersionId: tv.id, legacyIdToItemDefId };
}
