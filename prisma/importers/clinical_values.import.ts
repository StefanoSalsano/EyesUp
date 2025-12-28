import * as fs from 'node:fs';
import * as path from 'node:path';
import { parse } from 'csv-parse';
import type { PrismaClient, EyeSide } from '@prisma/client';

type ValueMeta = { id: number; type: string };

function toEyeSide(s: string | undefined | null): EyeSide {
  const v = (s ?? '').trim().toLowerCase();
  if (v === 'left') return 'left';
  if (v === 'right') return 'right';
  return 'none';
}

function parseByType(raw: string, type: string): { valBool?: boolean; valNum?: number; valText?: string } {
  const v = (raw ?? '').trim();
  if (v === '') return {};
  const t = (type ?? '').toLowerCase();

  if (t.includes('bool') || t === 'checkbutton') {
    const low = v.toLowerCase();
    if (low === '1' || low === 'true' || low === 'yes') return { valBool: true };
    if (low === '0' || low === 'false' || low === 'no') return { valBool: false };
    return { valText: v };
  }

  if (
    t.includes('float') ||
    t.includes('int') ||
    t.includes('num') ||
    t.includes('range') ||
    t.includes('logmar')
  ) {
    const n = Number(v.replace(',', '.'));
    if (!Number.isNaN(n)) return { valNum: n };
    return { valText: v };
  }

  return { valText: v };
}

function parseLegacyDate(s?: string): Date {
  if (!s) return new Date();
  return new Date(String(s).trim().replace(' ', 'T'));
}

export async function importClinicalValues(
  prisma: PrismaClient,
  opts?: { filePath?: string; batchSize?: number; templateVersionId?: number },
) {
  const filePath = opts?.filePath ?? path.resolve(process.cwd(), './resources/db-csv/clinical_values.csv');

  const batchSize = opts?.batchSize ?? 10_000;

  console.log(`🧾 Import clinical_values da ${filePath} (batch=${batchSize}) ...`);

  if (!fs.existsSync(filePath)) throw new Error(`File non trovato: ${filePath}`);

  let imported = 0;
  let skipped = 0;
  let totalRows = 0;

  const parser = fs.createReadStream(filePath).pipe(
    parse({
      delimiter: ';',
      columns: true,
      bom: true,
      trim: true,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true,
      relax_column_count_less: true,
      relax_column_count_more: true,
    }),
  );

  type Raw = {
    visitId: number;
    legacyValueCode: string;
    rawVal: string;
    eye: EyeSide;
    createdAt: Date;
    updatedAt: Date;
  };

  let rawBatch: Raw[] = [];

  const flush = async () => {
    if (!rawBatch.length) return;

    const visitIds = Array.from(new Set(rawBatch.map((r) => r.visitId).filter(Number.isFinite)));

    const codes = Array.from(new Set(rawBatch.map((r) => r.legacyValueCode).filter(Boolean)));

    const visits = await prisma.visit.findMany({
      where: { id: { in: visitIds } },
      select: { id: true, patientId: true },
    });

    const visitToPatient = new Map<number, number>(visits.map((v) => [v.id, v.patientId]));

    const valueDefs = await prisma.valueDef.findMany({
      where: {
        code: { in: codes },
        ...(opts?.templateVersionId ? { itemDef: { templateVersionId: opts.templateVersionId } } : {}),
      },
      select: { id: true, code: true, type: true },
    });

    const codeToMeta = new Map<string, ValueMeta>(
      valueDefs.map((vd) => [vd.code, { id: vd.id, type: vd.type }]),
    );

    const data: any[] = [];

    for (const r of rawBatch) {
      const patientId = visitToPatient.get(r.visitId);
      const meta = codeToMeta.get(r.legacyValueCode);

      if (!patientId || !meta) {
        skipped++;
        continue;
      }

      data.push({
        visitId: r.visitId,
        patientId,
        valueDefId: meta.id,
        eye: r.eye,
        ...parseByType(r.rawVal, meta.type),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      });
    }

    if (data.length) {
      await prisma.clinicalValue.createMany({ data });
      imported += data.length;

      if (imported % (batchSize * 5) === 0) {
        console.log(`… importati: ${imported} (skipped=${skipped})`);
      }
    }

    rawBatch = [];
  };

  for await (const record of parser as any) {
    totalRows++;

    rawBatch.push({
      visitId: Number(record.visit_id),
      legacyValueCode: String(record.value_id ?? '').trim(),
      rawVal: String(record.val ?? ''),
      eye: toEyeSide(record.eye),
      createdAt: parseLegacyDate(record.created_at),
      updatedAt: record.updated_at ? parseLegacyDate(record.updated_at) : parseLegacyDate(record.created_at),
    });

    if (rawBatch.length >= batchSize) await flush();
  }

  await flush();

  console.log(
    `✅ ClinicalValues CSV rows: ${totalRows}
➜ importati: ${imported}
➜ skippati: ${skipped}
➜ check: importati + skippati = ${imported + skipped}`,
  );
}
