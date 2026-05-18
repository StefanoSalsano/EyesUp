import { PrismaClient } from '@prisma/client';

import { importBuilds } from './importers/builds.import';
import { importUsers } from './importers/users.import';
import { seedUsers } from './seeds/users.seed';
import { seedDrugs } from './seeds/drugs.seed';
import { seedTreatmentTypes } from './seeds/treatment-types.seed';
import { seedDiagnosticTypes } from './seeds/diagnostic-types.seed';

import { importPatients } from './importers/patients.import';
import { importVisits } from './importers/visits.import';
import { importItems } from './importers/items.import';
import { importValues } from './importers/values.import';
import { importClinicalValues } from './importers/clinical_values.import';
import { importTreatments } from './importers/treatments.import';
import { seedTreatments } from './seeds/treatments.seed';

const prisma = new PrismaClient();

async function setSerial(table: string, column = 'id') {
  await prisma.$executeRawUnsafe(`
    SELECT setval(
             pg_get_serial_sequence('${table}','${column}'),
             COALESCE((SELECT MAX(${column}) FROM ${table}), 1),
             COALESCE((SELECT MAX(${column}) FROM ${table}) IS NOT NULL, false)
           );
  `);
}

async function main() {
  // 1) builds
  await importBuilds(prisma);
  await setSerial('builds', 'id');

  // 2) users
  await importUsers(prisma);
  await setSerial('users', 'id');

  // 3) seed extra users (se ti serve)
  await seedUsers(prisma);

  // 4) patients (patients.csv)
  await importPatients(prisma);
  await setSerial('patients', 'id');

  // 4.5) drugs
  await seedDrugs(prisma);

  // 4.6) treatment types
  await seedTreatmentTypes(prisma);

  // 4.7) diagnostic types
  await seedDiagnosticTypes(prisma);

  // 5) items (creates TemplateVersion)
  const { legacyIdToItemDefId, templateVersionId } = await importItems(prisma);
  await setSerial('item_defs', 'id');

  // 6) visits (visits.csv) - now uses templateVersionId from items
  await importVisits(prisma, templateVersionId);
  await setSerial('visits', 'id');

  // 7) values
  await importValues(prisma, legacyIdToItemDefId);
  await setSerial('value_defs', 'id');

  // 8) clinical values
  await importClinicalValues(prisma);
  await setSerial('clinical_values', 'id');

  // 9) treatments
  await importTreatments(prisma);
  await setSerial('treatments', 'id');
  if (process.env.SEED_TREATMENTS) {
    await seedTreatments(prisma);
  }

  console.log('✅ Import completato');
}

main()
  .catch((e) => {
    console.error('❌ Import error:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
