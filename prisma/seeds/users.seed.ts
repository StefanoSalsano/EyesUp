import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import * as argon2 from 'argon2';

export async function seedUsers(prisma: PrismaClient) {
  console.log('👤 Creazione utente di test...');

  const passwordHash = await argon2.hash('12345678', {
    type: argon2.argon2id,
  });

  const build = await prisma.build.findFirst();

  await prisma.user.create({
    data: {
      email: 'henos@libero.it',
      passwordHash,                // <-- campo giusto
      role: 'responsabile',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      ...(build ? { build: { connect: { id: build.id } } } : {}),
    },
  });

  console.log('✅ Utente creato');
}
