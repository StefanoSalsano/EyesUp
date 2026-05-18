import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';

type Row = Record<string, string>;

const DELIM = ';';
const BCVA_ITEM_LABEL = 'BCVA PER LONTANO';

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}

function normStr(v?: string) {
  if (v == null) return '';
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
  if (s === '') return null;
  const n = Number(s.replace(',', '.'));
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

/** ------- picker legacy -> metaJson helpers ------- */
function splitColumnsFromLegacyLabel(label: string) {
  const cols = String(label ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const safe = (cols.length ? cols : [label || 'VAL']).slice(0, 4);
  return safe.length ? safe : ['VAL'];
}

function normalizePickerDataJson(dataJson: unknown, columnsCount: number): Record<string, string> | null {
  if (!dataJson || typeof dataJson !== 'object') return null;

  const out: Record<string, string> = {};
  for (const [k, raw] of Object.entries(dataJson as Record<string, unknown>)) {
    const s = String(raw ?? '');

    // 1 colonna: nuovo formato atteso senza pipe
    if (columnsCount <= 1) {
      out[k] = s.includes('|') ? (s.split('|')[0] ?? '') : s;
      continue;
    }

    // multi-colonna: garantisci N colonne pipe-joined
    const parts = s.split('|');
    while (parts.length < columnsCount) parts.push('');
    out[k] = parts.slice(0, columnsCount).join('|');
  }

  return out;
}

function hasDataJson(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && Object.keys(v).length > 0;
}

function parseKeyNumber(key: string): number | null {
  const n = Number(String(key).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function bcvaExtrasForKey(key: string): { extra1: string; extra2: number } | null {
  const k = parseKeyNumber(key);
  if (k == null) return null;

  // Range inclusivi come da specifica
  if (k >= 1.3 && k <= 1.5) return { extra1: "CECITA'", extra2: 4 };
  if (k >= 1.1 && k <= 1.2) return { extra1: 'SEVERA', extra2: 3 };
  if (k >= 0.6 && k <= 1.0) return { extra1: 'MODERATA', extra2: 2 };
  if (k >= 0.4 && k <= 0.5) return { extra1: 'LIEVE', extra2: 1 };
  if (k <= 0.3) return { extra1: 'ASSENTE', extra2: 0 };

  return null;
}

/**
 * Importa values.csv in value_defs.
 * - ValueDef.legacyId = id legacy (INT)  <-- fondamentale per clinical_values
 * - ValueDef.code rimane string (qui: legacyId come string) per compatibilità con unique [itemDefId, code]
 * - Per type=picker:
 *   - crea metaJson SOLO se dataJson ha valori
 *   - normalizza dataJson in base al numero di colonne (derivate da label legacy splittata su '|')
 * - Per item "BCVA PER LONTANO" (picker):
 *   - aggiunge 2 extras: "Grado di disabilità visiva" (string) e "Score" (number)
 *   - popola metaJson.rows in base alle key (extra1/extra2)
 */
export async function importValues(prisma: PrismaClient, legacyItemIdToItemDefId: Map<number, number>) {
  const csvPath = './resources/db-csv/values.csv';
  console.log(`🧷 Import values da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, 'utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  // cache label itemDef per evitare query ripetute
  const itemLabelCache = new Map<number, string | null>();
  async function getItemLabel(itemDefId: number): Promise<string | null> {
    if (itemLabelCache.has(itemDefId)) return itemLabelCache.get(itemDefId)!;
    const it = await prisma.itemDef.findUnique({
      where: { id: itemDefId },
      select: { label: true },
    });
    const lbl = it?.label ?? null;
    itemLabelCache.set(itemDefId, lbl);
    return lbl;
  }

  let imported = 0;
  let skipped = 0;

  for (const r of rows) {
    const legacyId = toInt(pick(r, 'id'));
    const legacyItemId = toInt(pick(r, 'item_id'));

    if (!legacyId || !legacyItemId) {
      skipped++;
      continue;
    }

    const itemDefId = legacyItemIdToItemDefId.get(legacyItemId);
    if (!itemDefId) {
      skipped++;
      console.warn(`⚠️ values: item legacy id=${legacyItemId} non trovato (value legacy id=${legacyId})`);
      continue;
    }

    const code = String(legacyId);
    const label = normStr(pick(r, 'label'));
    const seq = toInt(pick(r, 'seq'), 0) ?? 0;
    const type = normStr(pick(r, 'type')) || 'unknown';

    if (type === 'space' || label.toUpperCase() === 'SPACE') {
      skipped++;
      continue;
    }

    const min = toFloatOrNull(pick(r, 'min'));
    const max = toFloatOrNull(pick(r, 'max'));
    const interval = toFloatOrNull(pick(r, 'interval'));

    const rawDataJson = toJsonOrNull(pick(r, 'data'));

    // default: come prima
    let dataJson: any = rawDataJson;
    let metaJson: any = null;
    let isPersistent = false;

    const itemLabel = await getItemLabel(itemDefId);

    // Imposta persistenza per DIABETE TIPO I e II sotto FAMILIARE
    if (itemLabel === 'FAMILIARE' && (label === 'DIABETE TIPO I' || label === 'DIABETE TIPO II')) {
      isPersistent = true;
    }

    // picker: crea metaJson SOLO se dataJson ha valori
    if (type === 'picker' && hasDataJson(rawDataJson)) {
      const columns = splitColumnsFromLegacyLabel(label);

      // meta base
      metaJson = {
        columns,
        extras: [],
        rows: {},
      };

      // normalizza dataJson
      const normalized = normalizePickerDataJson(rawDataJson, columns.length);
      if (normalized) dataJson = normalized;

      // BCVA PER LONTANO: aggiungi extras + rows
      if (itemLabel === BCVA_ITEM_LABEL) {
        metaJson.extras = [
          { key: 'extra1', label: 'Grado di disabilità visiva', type: 'string' },
          { key: 'extra2', label: 'Score', type: 'number' },
        ];

        const rowsMeta: Record<string, any> = {};
        for (const key of Object.keys(rawDataJson)) {
          const ex = bcvaExtrasForKey(key);
          if (ex) rowsMeta[key] = ex;
        }
        metaJson.rows = rowsMeta;
      }
    }

    await prisma.valueDef.upsert({
      where: {
        itemDefId_code: { itemDefId, code },
      },
      create: {
        itemDefId,
        legacyId,
        code,
        label,
        seq,
        type,
        min,
        max,
        interval,
        dataJson,
        metaJson,
        isPersistent,
      },
      update: {
        legacyId,
        label,
        seq,
        type,
        min,
        max,
        interval,
        dataJson,
        metaJson,
        isPersistent,
      },
    });

    imported++;
  }

  console.log(`✅ Values importate: ${imported}/${rows.length} (skipped=${skipped})`);
}
