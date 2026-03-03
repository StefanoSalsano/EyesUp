import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const start = new Date('2010-01-01T00:00:00.000Z');
  const end = new Date('2030-12-31T23:59:59.999Z');

  const patientsOrm = await prisma.patient.findMany({
    where: {
      visits: { some: { date: { gte: start, lte: end } } },
    },
    take: 5,
  });
  console.log('ORM (date):', patientsOrm.length);

  const patientsOrmCreated = await prisma.patient.findMany({
    where: {
      visits: { some: { createdAt: { gte: start, lte: end } } },
    },
    take: 5,
  });
  console.log('ORM (createdAt):', patientsOrmCreated.length);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
