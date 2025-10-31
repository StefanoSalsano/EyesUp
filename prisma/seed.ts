import { PrismaClient } from '@prisma/client';
import { seedBuilds } from './seeds/builds.seed';
import { seedUsers } from './seeds/users.seed';

const prisma = new PrismaClient();

async function main() {
  await seedBuilds(prisma);
  await seedUsers(prisma);
}

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
