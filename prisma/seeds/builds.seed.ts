import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

export async function seedBuilds(prisma: PrismaClient) {
  console.log('🏗️  Creazione build di test...');
  await prisma.build.create({
    data: {
      title: 'Sede principale',
      chief: faker.person.fullName(),
      structure: faker.company.name(),
      address: faker.location.streetAddress(),
      phone: faker.phone.number(),
      email: faker.internet.email(),
      code: 'BLD-001',
      notes: faker.lorem.sentence(),
    },
  });
  console.log('✅ Build creata');
}
