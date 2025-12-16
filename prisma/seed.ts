import { PrismaClient } from '@prisma/client';
// import { seedBuilds } from './seeds/builds.seed';
// import { seedUsers } from './seeds/users.seed';
// import { seedPatients } from './seeds/patients.seed';
import { importBuilds } from "./importers/builds.import";
import { importUsers } from "./importers/users.import";

const prisma = new PrismaClient();

// Seed
// async function main() {
//   await seedBuilds(prisma);   // 50 BLD-xxx
//   await seedUsers(prisma);    // +2 USR-00x e 2 utenti
//   await seedPatients(prisma); // 50 pazienti su BLD-xxx
// }

async function main() {
  await importBuilds(prisma);
  await importUsers(prisma);

  await prisma.$executeRawUnsafe(`
    SELECT setval(
        pg_get_serial_sequence('builds','id'),
        (SELECT MAX(id) FROM builds)
        );
    `);

}

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
