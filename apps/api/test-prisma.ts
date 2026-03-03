import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    const visits = await prisma.visit.findMany({ take: 2 });
    console.log('Visits found:', visits.length);
    if (visits.length > 0) {
      console.log('First visit date:', visits[0].date);
      console.log('First visit createdAt:', visits[0].createdAt);
    }
  } catch (e) {
    console.error('Error:', e);
  }
}
main().finally(() => prisma.$disconnect());
