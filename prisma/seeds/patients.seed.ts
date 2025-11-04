import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

export async function seedPatients(prisma: PrismaClient) {
  const COUNT = Number(process.env.SEED_PATIENTS ?? '50');
  console.log(`🧑‍⚕️ Creo ${COUNT} pazienti (ognuno su una build BLD diversa)...`);

  // prendi solo le build “normali” (esclude le USR-xxx)
  const blds = await prisma.build.findMany({
    where: { code: { startsWith: 'BLD-' } },
    orderBy: { code: 'asc' },
    select: { id: true, code: true },
  });

  if (blds.length < COUNT) {
    console.warn(`⚠️ Build BLD disponibili: ${blds.length}. Farò round-robin sulle disponibili.`);
  }

  for (let i = 0; i < COUNT; i++) {
    const buildId = blds.length ? blds[i % blds.length].id : undefined;

    const gender = faker.helpers.arrayElement(['M', 'F', 'X']);
    const birthDate = faker.date.birthdate({ min: 1940, max: 2010, mode: 'year' });
    const email = faker.datatype.boolean() ? faker.internet.email().toLowerCase() : null;

    await prisma.patient.create({
      data: {
        name: faker.person.firstName(),
        surname: faker.person.lastName(),
        fiscal_code: faker.string.alphanumeric(16).toUpperCase(),
        gender,
        ethnicity: faker.location.country(),

        birth_date: birthDate,
        birth_place: faker.location.city(),

        formatted_address: faker.location.streetAddress(),
        city: faker.location.city(),
        postal_code: faker.location.zipCode(),
        address: faker.location.streetAddress(),
        district: faker.location.state(),

        email,
        phone_country: '+39',
        phone_main: faker.phone.number(),

        info: faker.datatype.boolean() ? faker.lorem.sentence() : null,

        ...(buildId ? { build: { connect: { id: buildId } } } : {}),
      },
    });
  }

  console.log('✅ Pazienti creati e distribuiti sulle build BLD');
}
