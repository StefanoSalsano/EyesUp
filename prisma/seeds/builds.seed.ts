import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

export async function seedBuilds(prisma: PrismaClient) {
  const COUNT = Number(process.env.SEED_BUILDS ?? '50'); // solo build “normali”
  console.log(`🏗️  Creo ${COUNT} build (BLD-xxx)...`);

  for (let i = 0; i < COUNT; i++) {
    await prisma.build.create({
      data: {
        title: i === 0 ? 'Sede principale' : `Sede #${String(i + 1).padStart(2, '0')}`,
        chief: faker.person.fullName(),
        structure: faker.company.name(),
        address: faker.location.streetAddress(),
        phone: faker.phone.number(),
        email: faker.internet.email(),
        code: `BLD-${String(i + 1).padStart(3, '0')}`, // BLD-001..BLD-050
        notes: faker.lorem.sentence(),
      },
    });
  }
  console.log('✅ Build (BLD-xxx) create');
}
