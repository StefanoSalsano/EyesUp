import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import * as argon2 from 'argon2';

export async function seedUsers(prisma: PrismaClient) {
  console.log('👤 Creo utenti e le loro build dedicate...');

  // Crea 2 build dedicate agli utenti
  const userBuild1 = await prisma.build.create({
    data: {
      title: 'Sede Utente #1',
      chief: faker.person.fullName(),
      structure: faker.company.name(),
      address: faker.location.streetAddress(),
      phone: faker.phone.number(),
      email: faker.internet.email(),
      code: 'USR-001', // marcatore per escluderle dai pazienti
      notes: 'Build dedicata all’utente 1',
    },
  });

  const userBuild2 = await prisma.build.create({
    data: {
      title: 'Sede Utente #2',
      chief: faker.person.fullName(),
      structure: faker.company.name(),
      address: faker.location.streetAddress(),
      phone: faker.phone.number(),
      email: faker.internet.email(),
      code: 'USR-002',
      notes: 'Build dedicata all’utente 2',
    },
  });

  const passwordHash = await argon2.hash('12345678', { type: argon2.argon2id });

  await prisma.user.upsert({
    where: { email: 'henos@libero.it' },
    update: {
      passwordHash,
      role: 'admin',
      name: 'Davide',
      surname: 'Palmisano',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      // Don't update build relation if exists, or update it?
      // For simplicity, let's just ensure it exists.
    },
    create: {
      email: 'henos@libero.it',
      passwordHash,
      role: 'admin',
      name: 'Davide',
      surname: 'Palmisano',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: { connect: { id: userBuild1.id } },
    },
  });

  await prisma.user.upsert({
    where: { email: 'simone.difrancesco@goonitalia.it' },
    update: {
      passwordHash,
      role: 'admin',
      name: 'Simone',
      surname: 'Di Francesco',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
    },
    create: {
      email: 'simone.difrancesco@goonitalia.it',
      passwordHash,
      role: 'admin',
      name: 'Simone',
      surname: 'Di Francesco',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: { connect: { id: userBuild2.id } },
    },
  });

  await prisma.user.upsert({
    where: { email: 'fabio.patriarca@goonitalia.it' },
    update: {
      passwordHash,
      role: 'admin',
      name: 'Fabio',
      surname: 'Patriarca',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
    },
    create: {
      email: 'fabio.patriarca@goonitalia.it',
      passwordHash,
      role: 'admin',
      name: 'Fabio',
      surname: 'Patriarca',
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: { connect: { id: userBuild2.id } },
    },
  });

  await prisma.user.upsert({
    where: { email: 'rccfrc00@gmail.com' },
    update: {
      passwordHash,
      role: 'admin',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
    },
    create: {
      email: 'rccfrc00@gmail.com',
      passwordHash,
      role: 'admin',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: { connect: { id: userBuild2.id } },
    },
  });

  await prisma.user.upsert({
    where: { email: 'lcerri84@gmail.com' },
    update: {
      passwordHash,
      role: 'admin',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
    },
    create: {
      email: 'lcerri84@gmail.com',
      passwordHash,
      role: 'admin',
      name: faker.person.firstName(),
      surname: faker.person.lastName(),
      title: 'dott',
      info: faker.lorem.sentence(),
      avatar: faker.image.avatar(),
      build: { connect: { id: userBuild2.id } },
    },
  });

  console.log('✅ 5 utenti creati con le loro build (USR-001/002). Totale build: 50 BLD + 3 USR = 53');
}
