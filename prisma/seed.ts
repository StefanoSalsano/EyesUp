import { PrismaClient } from '@prisma/client';
import { seedBuilds } from './seeds/builds.seed';
import { seedUsers } from './seeds/users.seed';
import { seedPatients } from './seeds/patients.seed';

const prisma = new PrismaClient();

async function main() {
  await seedBuilds(prisma);   // 50 BLD-xxx
  await seedUsers(prisma);    // +2 USR-00x e 2 utenti
  await seedPatients(prisma); // 50 pazienti su BLD-xxx
}

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
