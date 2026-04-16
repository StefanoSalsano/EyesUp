import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';
import { PatientGender, PatientEthnicity } from '../../libs/contracts/src';

type Row = Record<string, string>;

const DELIM = ';';

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}

function nullIfEmpty(v?: string) {
  if (v == null) return null;
  const s = v.trim();
  return s === '' ? null : s;
}

function toIntOrNull(v?: string) {
  const s = v?.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function toDateOrNull(v?: string) {
  const s = v?.trim();
  if (!s) return null;
  // MySQL export: "YYYY-MM-DD HH:mm:ss" -> interpreto UTC
  return new Date(s.replace(' ', 'T') + 'Z');
}

function mapGender(v?: string): PatientGender {
  const s = v?.trim().toUpperCase();
  switch (s) {
    case 'M':
      return PatientGender.Male;
    case 'F':
      return PatientGender.Female;
    default:
      return PatientGender.Other;
  }
}

function mapEthnicity(v?: string): PatientEthnicity {
  const s = v?.trim();
  switch (s) {
    case 'Caucasica':
      return PatientEthnicity.Caucasian;
    case 'Africana':
      return PatientEthnicity.African;
    case 'Asiatica':
      return PatientEthnicity.Asian;
    default:
      return PatientEthnicity.Caucasian;
  }
}

export async function importPatients(prisma: PrismaClient) {
  const csvPath = './resources/db-csv/patients.csv';
  console.log(`🧑‍⚕️ Import patients da ${csvPath} ...`);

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

  for (const r of rows) {
    const idStr = pick(r, 'id');
    const fiscalCode = pick(r, 'fiscal_code')?.trim();

    // nel tuo schema fiscalCode è @unique e NON nullable → skip se manca
    if (!fiscalCode) continue;

    const id = idStr ? Number(idStr) : null;

    const data = {
      buildId: toIntOrNull(pick(r, 'build_id')),
      name: (pick(r, 'name') ?? '').trim(),
      surname: (pick(r, 'surname') ?? '').trim(),
      fiscalCode,

      gender: mapGender(pick(r, 'gender')),
      ethnicity: mapEthnicity(pick(r, 'ethnicity')),

      birthDate: (() => {
        const d = toDateOrNull(pick(r, 'birth_date'));
        // birthDate nel tuo schema NON è nullable → fallback hard
        return d ?? new Date('1970-01-01T00:00:00Z');
      })(),
      birthPlace: (pick(r, 'birth_place') ?? 'UNDEFINED').trim(),

      formattedAddress: nullIfEmpty(pick(r, 'formatted_address')),
      city: nullIfEmpty(pick(r, 'city')),
      postalCode: nullIfEmpty(pick(r, 'postal_code')),
      address: nullIfEmpty(pick(r, 'address')),
      district: nullIfEmpty(pick(r, 'district')),

      email: nullIfEmpty(pick(r, 'email')),
      phoneCountry: nullIfEmpty(pick(r, 'phone_country')),
      phoneMain: nullIfEmpty(pick(r, 'phone_main')),

      info: nullIfEmpty(pick(r, 'info')),
      avatar: nullIfEmpty(pick(r, 'avatar')),
      avatarThumb: nullIfEmpty(pick(r, 'avatar_thumb')),
      avatarThumbCircle: nullIfEmpty(pick(r, 'avatar_thumb_circle')),

      lock: (() => {
        const v = pick(r, 'lock')?.trim();
        if (!v) return 0;
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
      })(),
      lockTimestamp: toDateOrNull(pick(r, 'lock_timestamp')),

      createdAt: toDateOrNull(pick(r, 'created_at')) ?? new Date(),
      updatedAt: toDateOrNull(pick(r, 'updated_at')) ?? new Date(),
    };

    // rerun-safe: upsert su fiscalCode (unique) o su id se vuoi preservare id
    if (id != null) {
      await prisma.patient.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      });
    } else {
      await prisma.patient.upsert({
        where: { fiscalCode },
        create: data,
        update: data,
      });
    }

    imported++;
  }

  console.log(`✅ Patients importati: ${imported}/${rows.length}`);
}
