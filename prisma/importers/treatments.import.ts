import { PrismaClient, EyeSide } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';

type Row = Record<string, string>;
const DELIM = ';';

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) {
    if (r[k] !== undefined && r[k] !== '') return r[k];
  }
  return undefined;
}

function toDateOrNull(v?: string) {
  const s = v?.trim();
  if (!s) return null;
  return new Date(s.replace(' ', 'T') + 'Z');
}

function parseEye(v?: string): EyeSide {
  const s = v?.trim().toLowerCase();
  if (s === 'left') return EyeSide.left;
  if (s === 'right') return EyeSide.right;
  return EyeSide.none;
}

export async function importTreatments(prisma: PrismaClient) {
  const csvPath = './resources/db-csv/treatments.csv';
  console.log(`💊 Import treatments da ${csvPath} ...`);

  if (!fs.existsSync(csvPath)) {
    console.log(`⚠️ CSV non trovato: ${csvPath}, skip import.`);
    return;
  }

  // Fetch all treatment types to create a mapping
  const treatmentTypes = await prisma.treatmentType.findMany();
  const typeMap = new Map(treatmentTypes.map((t) => [t.name, t.id]));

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
    const existsPatient = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true },
    });
    if (!existsPatient) {
      skipped++;
      continue;
    }

    const drugIdStr = pick(r, 'drug_id');
    let drugId = drugIdStr ? Number(drugIdStr) : null;
    const typeName = pick(r, 'type') ?? null;
    const isIvt = typeName === 'IVT';

    // Mappatura verso il nuovo sistema di TreatmentType
    const typeId = typeName ? typeMap.get(typeName) ?? null : null;

    const rawUntreated = pick(r, 'untreated') === '1';
    const rawMissing = pick(r, 'missing') === '1';

    if (drugId === 0) drugId = null;

    let drugName: string | null = null;
    let drugBrand: string | null = null;

    if (!isIvt) {
      // Se non è IVT, forziamo il farmaco a null (ignora eventuali errori nel file)
      drugId = null;
    } else {
      // Regole per IVT
      if (drugId) {
        const existsDrug = await prisma.drug.findUnique({ where: { id: drugId } });
        if (!existsDrug) {
          drugId = null;
        } else {
          drugName = existsDrug.name;
          drugBrand = existsDrug.brand;
        }
      }

      if (!drugId) {
        if (!rawMissing && !rawUntreated) {
          // Manca il farmaco e non è missing/untreated: servono lotto e scadenza per salvarlo!
          const hasLot = !!pick(r, 'lot');
          const hasExp = !!pick(r, 'expiration_date');
          if (!hasLot || !hasExp) {
            console.log(
              `⚠️ Skip riga ${id} (IVT senza farmaco, senza missing/untreated, e senza lotto/scadenza completi)`,
            );
            skipped++;
            continue; // scartato
          }
        }
      }
    }

    const data = {
      patientId,
      drugId,
      drugName,
      drugBrand,
      typeId,
      treatmentTypeName: typeName, // Snapshot del nome
      date,
      eye: parseEye(pick(r, 'eye')),
      surgeon: pick(r, 'surgeon') ?? null,
      expirationDate: toDateOrNull(pick(r, 'expiration_date')),
      lot: pick(r, 'lot') ?? null,
      complications: pick(r, 'complications') ?? null,
      notes: pick(r, 'notes') ?? null,
      untreated: rawUntreated,
      missing: rawMissing,
      createdAt: toDateOrNull(pick(r, 'created_at')) ?? new Date(),
      updatedAt: toDateOrNull(pick(r, 'updated_at')) ?? new Date(),
    };

    await (prisma.treatment.upsert as any)({
      where: { id },
      create: { id, ...data },
      update: data,
    });

    imported++;
  }

  console.log(`✅ Treatments importati: ${imported}/${rows.length} (skipped=${skipped})`);
}
