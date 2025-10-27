import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';

export async function seedUsers(prisma: PrismaClient) {
  console.log('👤 Creazione utente di test...');
  const password = await bcrypt.hash('12345678', 10);
  const build = await prisma.build.findFirst();

  await prisma.user.create({
    data: {
      email: 'henos@libero.it',
      password,
      role: 'responsabile',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: build ? { connect: { id: build.id } } : undefined,
    },
  });
  console.log('✅ Utente creato');
}
