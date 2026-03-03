import { PrismaClient, VisitStatus } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Fixing visits status to draft...');
  // Prisma types might not allow `null` for status depending on version, so we use executeRaw
  // Use updateMany instead of raw SQL to avoid dialect configuration warnings
  await prisma.visit.updateMany({
    where: { status: null as unknown as VisitStatus },
    data: { status: VisitStatus.draft },
  });
  console.log('Fixed visits status to draft.');
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
