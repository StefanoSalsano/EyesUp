import { PrismaClient } from "@prisma/client";
import * as fs from "node:fs";
import { parse } from "csv-parse/sync";

type Row = Record<string, string>;
const DELIM = ";";

function pick(r: Row, ...keys: string[]) {
  for (const k of keys) if (r[k] !== undefined) return r[k];
  return undefined;
}
function nullIfEmpty(v?: string) {
  if (v == null) return null;
  const s = v.trim();
  return s === "" ? null : s;
}
function toDate(v?: string) {
  if (!v) return undefined;
  return new Date(v.replace(" ", "T") + "Z"); // MySQL → UTC
}

export async function importPatients(prisma: PrismaClient) {
  const csvPath = "./resources/db-csv/patients.csv";
  console.log(`🧑‍⚕️ Import patients da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, "utf8");
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  for (const r of rows) {
    const fiscalCode = pick(r, "fiscal_code");
    if (!fiscalCode) continue;

    const idStr = pick(r, "id");
    const buildIdRaw = pick(r, "build_id");

    const data = {
      buildId: buildIdRaw ? Number(buildIdRaw) : null,

      name: pick(r, "name")!,
      surname: pick(r, "surname")!,
      fiscalCode,
      gender: pick(r, "gender")!,
      ethnicity: pick(r, "ethnicity")!,

      birthDate: toDate(pick(r, "birth_date"))!,
      birthPlace: pick(r, "birth_place")!,

      formattedAddress: nullIfEmpty(pick(r, "formatted_address")),
      city: nullIfEmpty(pick(r, "city")),
      postalCode: nullIfEmpty(pick(r, "postal_code")),
      address: nullIfEmpty(pick(r, "address")),
      district: nullIfEmpty(pick(r, "district")),

      email: nullIfEmpty(pick(r, "email")),
      phoneCountry: nullIfEmpty(pick(r, "phone_country")),
      phoneMain: nullIfEmpty(pick(r, "phone_main")),

      info: nullIfEmpty(pick(r, "info")),
      avatar: nullIfEmpty(pick(r, "avatar")),
      avatarThumb: nullIfEmpty(pick(r, "avatar_thumb")),
      avatarThumbCircle: nullIfEmpty(pick(r, "avatar_thumb_circle")),

      lock: Number(pick(r, "lock") ?? 0),
      lockTimestamp: toDate(pick(r, "lock_timestamp")) ?? null,

      createdAt: toDate(pick(r, "created_at")) ?? new Date(),
      updatedAt: toDate(pick(r, "updated_at")) ?? new Date(),
    };

    if (idStr) {
      const id = Number(idStr);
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
  }

  console.log(`✅ Patients importati: ${rows.length}`);
}
