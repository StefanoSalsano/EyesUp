import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

dotenv.config({
  path: path.resolve(__dirname, '../../..', '.env.test'), // apps/api/test -> repo root
  override: true,
});

// (opzionale) per verificare
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing: .env.test not loaded');
}

const prisma = new PrismaClient();

beforeEach(async () => {
  await prisma.patient.deleteMany({
    where: { fiscalCode: { startsWith: 'TEST_' } },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
