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
  // MySQL: "YYYY-MM-DD HH:mm:ss" -> interpreto UTC
  return new Date(v.replace(" ", "T") + "Z");
}

export async function importBuilds(prisma: PrismaClient) {
  const csvPath = "./resources/db-csv/builds.csv";
  console.log(`🏗️  Import builds da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, "utf8");
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  for (const r of rows) {
    const idStr = pick(r, "id");
    if (!idStr) continue;
    const id = Number(idStr);

    const createdAt =
      toDate(pick(r, "createdAt", "created_at")) ?? new Date();
    const updatedAt =
      toDate(pick(r, "updatedAt", "updated_at")) ?? new Date();

    await prisma.build.upsert({
      where: { id },
      create: {
        id,
        title: nullIfEmpty(pick(r, "title")),
        chief: nullIfEmpty(pick(r, "chief")),
        structure: nullIfEmpty(pick(r, "structure")),
        address: nullIfEmpty(pick(r, "address")),
        phone: nullIfEmpty(pick(r, "phone")),
        email: nullIfEmpty(pick(r, "email")),
        code: nullIfEmpty(pick(r, "code")),
        notes: nullIfEmpty(pick(r, "notes")),
        createdAt,
        updatedAt,
      },
      update: {
        title: nullIfEmpty(pick(r, "title")),
        chief: nullIfEmpty(pick(r, "chief")),
        structure: nullIfEmpty(pick(r, "structure")),
        address: nullIfEmpty(pick(r, "address")),
        phone: nullIfEmpty(pick(r, "phone")),
        email: nullIfEmpty(pick(r, "email")),
        code: nullIfEmpty(pick(r, "code")),
        notes: nullIfEmpty(pick(r, "notes")),
        updatedAt,
      },
    });
  }

  console.log(`✅ Build importate: ${rows.length}`);
}
