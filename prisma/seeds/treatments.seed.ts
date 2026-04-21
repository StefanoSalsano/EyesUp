import { PrismaClient, EyeSide } from '@prisma/client';
import { faker } from '@faker-js/faker';

export async function seedTreatments(prisma: PrismaClient) {
  const COUNT = Number(process.env.SEED_TREATMENTS ?? '20');
  console.log(`💊 Creo ${COUNT} treatments dummy...`);

  const patients = await prisma.patient.findMany({ select: { id: true } });
  const drugs = await prisma.drug.findMany({ select: { id: true, name: true, brand: true } });
  const treatmentTypes = await prisma.treatmentType.findMany({ select: { id: true } });

  if (!patients.length) {
    console.warn(`⚠️ Nessun paziente trovato, impossibile creare treatments.`);
    return;
  }
  if (!treatmentTypes.length) {
    console.warn(`⚠️ Nessun tipo di trattamento trovato. Creare prima i tipi.`);
    return;
  }

  let created = 0;
  for (let i = 0; i < COUNT; i++) {
    const patientId = faker.helpers.arrayElement(patients).id;
    const drug = drugs.length ? faker.helpers.arrayElement(drugs) : null;
    const drugId = drug ? drug.id : null;
    const drugName = drug ? drug.name : null;
    const drugBrand = drug ? (drug.brand ?? null) : null;
    const typeId = faker.helpers.arrayElement(treatmentTypes).id;

    await prisma.treatment.create({
      data: {
        patientId,
        drugId,
        drugName,
        drugBrand,
        typeId,
        date: faker.date.past(),
        eye: faker.helpers.arrayElement([EyeSide.left, EyeSide.right, EyeSide.none]),
        surgeon: faker.person.fullName(),
        expirationDate: faker.date.future(),
        lot: faker.string.alphanumeric(8).toUpperCase(),
        complications: faker.datatype.boolean() ? faker.lorem.sentence() : '',
        notes: faker.datatype.boolean() ? faker.lorem.paragraph() : '',
        untreated: faker.datatype.boolean(),
        missing: faker.datatype.boolean(),
        files: {
          create: faker.datatype.boolean()
            ? [
                {
                  filename: 'oct-scan.jpg',
                  type: 'image',
                  mimetype: 'image/jpeg',
                  path: '/dummy-path/oct-scan.jpg',
                  size: 1024 * faker.number.int({ min: 50, max: 2000 }),
                },
              ]
            : [],
        },
      },
    });
    created++;
  }

  console.log(`✅ ${created} Treatments creati`);
}
