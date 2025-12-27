import { PrismaClient } from '@prisma/client';
import { importBuilds } from "./importers/builds.import";
import { importUsers } from "./importers/users.import";
import { importPatients } from "./importers/patients.import";
import { seedUsers } from "./seeds/users.seed";

const prisma = new PrismaClient();

async function main() {
  await importBuilds(prisma);
  await prisma.$executeRaw`
    SELECT setval(
      pg_get_serial_sequence('builds','id'),
      (SELECT MAX(id) FROM builds)
    );
  `;

  await importUsers(prisma);
  await prisma.$executeRaw`
    SELECT setval(
      pg_get_serial_sequence('users','id'),
      (SELECT MAX(id) FROM users)
    );
  `;

  // user seed
  await seedUsers(prisma);

  await importPatients(prisma);
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('patients','id'), (SELECT MAX(id) FROM patients));
  `;
}

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
