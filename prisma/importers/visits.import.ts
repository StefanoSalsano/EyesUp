import { PrismaClient, VisitStatus } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';

type Row = Record<string, string>;
const DELIM = ';';

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}

function toDateOrNull(v?: string) {
  const s = v?.trim();
  if (!s) return null;
  return new Date(s.replace(' ', 'T') + 'Z');
}

export async function importVisits(prisma: PrismaClient, templateVersionId = 1) {
  const csvPath = './resources/db-csv/visits.csv';
  console.log(`📅 Import visits da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, 'utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
    bom: true,
  }) as Row[];

  let imported = 0;
  let skipped = 0;

  for (const r of rows) {
    const idStr = pick(r, 'id');
    const patientIdStr = pick(r, 'patient_id');
    const dateStr = pick(r, 'date');

    const id = idStr ? Number(idStr) : null;
    const patientId = patientIdStr ? Number(patientIdStr) : null;
    const date = toDateOrNull(dateStr);

    if (!id || !patientId || !date) {
      skipped++;
      continue;
    }

    // se patient non esiste, skip (evita crash seed)
    const exists = await prisma.patient.findUnique({ where: { id: patientId }, select: { id: true } });
    if (!exists) {
      skipped++;
      continue;
    }

    const statusStr = pick(r, 'status')?.trim().toLowerCase();
    const isClosed = statusStr === 'closed';

    const rawClosedBy = pick(r, 'closed_by')?.trim() ?? null;
    const closedBy = rawClosedBy && rawClosedBy.toLowerCase() !== 'undefined' ? rawClosedBy : null;

    const rawCreatedBy = pick(r, 'created_by')?.trim() ?? null;
    const createdBy = rawCreatedBy && rawCreatedBy.toLowerCase() !== 'undefined' ? rawCreatedBy : null;

    const rawUpdatedBy = pick(r, 'updated_by')?.trim() ?? null;
    const updatedBy = rawUpdatedBy && rawUpdatedBy.toLowerCase() !== 'undefined' ? rawUpdatedBy : null;

    const closedAt = toDateOrNull(pick(r, 'closed_at'));

    const createdAt = toDateOrNull(pick(r, 'created_at')) ?? new Date();
    const updatedAt = toDateOrNull(pick(r, 'updated_at')) ?? new Date();

    const data = {
      patientId,
      date,
      templateVersionId,
      status: isClosed ? VisitStatus.closed : VisitStatus.draft,
      createdBy,
      updatedBy,
      closedBy,
      closedAt,
      createdAt,
      updatedAt,
    };

    await prisma.visit.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });

    imported++;
  }

  console.log(`✅ Visits importate: ${imported}/${rows.length} (skipped=${skipped})`);
}
