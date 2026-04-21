import { PrismaClient } from '@prisma/client';

export async function seedTreatmentTypes(prisma: PrismaClient) {
  console.log('🌱 Seeding treatment types...');

  const treatmentTypes = [
    { id: 1, name: 'IVT', hasDrug: true },
    { id: 2, name: 'Las', hasDrug: false },
    { id: 3, name: 'ALT', hasDrug: false },
    { id: 4, name: 'IYAG', hasDrug: false },
    { id: 5, name: 'CYAG', hasDrug: false },
    { id: 6, name: 'Crio', hasDrug: false },
    { id: 7, name: 'CFC', hasDrug: false },
    { id: 8, name: 'PDT', hasDrug: false },
    { id: 9, name: 'FACO', hasDrug: false },
    { id: 10, name: 'PPV', hasDrug: false },
    { id: 11, name: 'Trab', hasDrug: false },
    { id: 12, name: 'STI', hasDrug: false },
    { id: 13, name: 'AL', hasDrug: false },
  ];

  for (const type of treatmentTypes) {
    await prisma.treatmentType.upsert({
      where: { id: type.id },
      create: type,
      update: type,
    });
  }

  await prisma.$executeRawUnsafe(`
        SELECT setval(
            pg_get_serial_sequence('treatment_types','id'),
            COALESCE((SELECT MAX(id) FROM treatment_types), 1),
            COALESCE((SELECT MAX(id) FROM treatment_types) IS NOT NULL, false)
        );
    `);

  console.log('✅ Treatment types seeded');
}
