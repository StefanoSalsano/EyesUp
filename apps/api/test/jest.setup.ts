import * as dotenv from 'dotenv';
import * as path from 'path';
import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

const ROOT = path.resolve(__dirname, '../../..'); // repo root
dotenv.config({ path: path.join(ROOT, '.env.test'), override: true });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error('DATABASE_URL missing');
if (!dbUrl.includes('eyesup_test')) throw new Error(`Refusing non-test DB: ${dbUrl}`);

const SCHEMA = path.join(ROOT, 'prisma/schema.prisma');

execSync(`npx prisma migrate deploy --schema "${SCHEMA}"`, {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: dbUrl },
  cwd: ROOT,
});

export const prisma = new PrismaClient();

beforeEach(async () => {
  await prisma.patient.deleteMany({
    where: { fiscalCode: { startsWith: 'TEST_' } },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
