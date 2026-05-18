import { PrismaClient } from '@prisma/client';

export async function seedDiagnosticTypes(prisma: PrismaClient) {
  console.log('🌱 Seeding diagnostic types...');

  const types = [
    { id: 1, name: 'Tonometria' },
    { id: 2, name: 'Oftalmoscopia' },
    { id: 3, name: 'Refrattometria' },
  ];

  for (const type of types) {
    await prisma.diagnosticType.upsert({
      where: { id: type.id },
      create: type,
      update: type,
    });
  }

  await prisma.$executeRawUnsafe(`
        SELECT setval(
            pg_get_serial_sequence('diagnostic_types','id'),
            COALESCE((SELECT MAX(id) FROM diagnostic_types), 1),
            COALESCE((SELECT MAX(id) FROM diagnostic_types) IS NOT NULL, false)
        );
    `);

  console.log('✅ Diagnostic types seeded');
}
