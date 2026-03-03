import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs';
import { parse } from 'csv-parse/sync';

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

function toDate(v?: string) {
  if (!v) return undefined;
  // MySQL: "YYYY-MM-DD HH:mm:ss" -> interpreto UTC
  return new Date(v.replace(' ', 'T') + 'Z');
}

export async function importUsers(prisma: PrismaClient) {
  const csvPath = './resources/db-csv/users.csv';
  console.log(`👤 Import users da ${csvPath} ...`);

  const content = fs.readFileSync(csvPath, 'utf8');
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    delimiter: DELIM,
    quote: '"',
    trim: true,
  }) as Row[];

  for (const r of rows) {
    const idStr = pick(r, 'id');
    const email = pick(r, 'email')?.trim();

    if (!email) continue;

    // Laravel bcrypt hash è qui:
    const passwordHash = pick(r, 'password');
    if (!passwordHash) {
      throw new Error(`Password hash mancante per email=${email}`);
    }

    const buildIdRaw = pick(r, 'build_id');
    const buildId = buildIdRaw ? Number(buildIdRaw) : null;

    const createdAt = toDate(pick(r, 'created_at')) ?? new Date();
    const updatedAt = toDate(pick(r, 'updated_at')) ?? new Date();

    const data = {
      buildId,
      role: pick(r, 'role') ?? 'UNDEFINED',
      name: nullIfEmpty(pick(r, 'name')),
      surname: nullIfEmpty(pick(r, 'surname')),
      email,
      passwordHash, // <-- NON TOCCARE
      title: nullIfEmpty(pick(r, 'title')),
      info: nullIfEmpty(pick(r, 'info')),
      avatar: nullIfEmpty(pick(r, 'avatar')),
      emailVerifiedAt: toDate(pick(r, 'email_verified_at')) ?? null,
      confirmationCode: nullIfEmpty(pick(r, 'confirmation_code')),
      createdAt,
      updatedAt,
    };

    // Se l'id esiste e vuoi preservarlo: upsert su id,
    // altrimenti upsert su email (consigliato per rerun).
    if (idStr) {
      const id = Number(idStr);
      await prisma.user.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      });
    } else {
      await prisma.user.upsert({
        where: { email },
        create: data,
        update: data,
      });
    }
  }

  console.log(`✅ Users importati: ${rows.length}`);
}
