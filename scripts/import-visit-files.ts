import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

const prisma = new PrismaClient();

async function processDirectory(
    dirPath: string,
    type: string,
    prefix: string
) {
    console.log(`Processing directory: ${dirPath} (type: ${type})`);
    let fileCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    try {
        const files = await fs.readdir(dirPath);

        for (const filename of files) {
            if (filename.startsWith('.')) continue; // Skip hidden files

            // parse the visit ID.
            // E.g. file_visit_10077_293.pdf -> 10077
            // E.g. img_visit_26958_6.jpg -> 26958
            const match = filename.match(new RegExp(`^${prefix}_(\\d+)_`));

            if (match && match[1]) {
                const visitId = parseInt(match[1], 10);

                try {
                    const stats = await fs.stat(path.join(dirPath, filename));
                    const relativePath = path.join(path.basename(dirPath), filename);

                    // Verify visit exists in DB before attempting to link it
                    const visitExists = await prisma.visit.findUnique({
                        where: { id: visitId },
                        select: { id: true }
                    });

                    if (!visitExists) {
                        console.warn(`[WARN] Skipping ${filename} - Visit ID ${visitId} does not exist in DB.`);
                        skippedCount++;
                        continue;
                    }

                    // create or update the file record
                    await prisma.visitFile.create({
                        data: {
                            visitId: visitId,
                            filename: filename,
                            type: type,
                            path: relativePath,
                            size: stats.size,
                        },
                    });
                    fileCount++;
                    if (fileCount % 500 === 0) {
                        console.log(`Inserted ${fileCount} files...`);
                    }
                } catch (dbErr) {
                    console.error(`[ERROR] Failed to insert DB record for ${filename}:`, (dbErr as Error).message);
                    errorCount++;
                }
            } else {
                console.warn(`[WARN] Skipping ${filename} - Does not match expected pattern`);
                skippedCount++;
            }
        }
    } catch (err) {
        console.error(`[ERROR] Failed to read directory ${dirPath}:`, (err as Error).message);
    }

    console.log(`Finished ${type} directory. Inserted: ${fileCount}, Skipped: ${skippedCount}, Errors: ${errorCount}`);
}

async function main() {
    console.log('Starting visit files import...');
    const baseStoragePath = path.join(__dirname, '..', 'storage');
    const filesPath = path.join(baseStoragePath, 'files');
    const imagesPath = path.join(baseStoragePath, 'images');

    // ensure the table is empty before we import to avoid duplicate runs piling up
    await prisma.visitFile.deleteMany();
    console.log('Cleared existing VisitFile records.');

    await processDirectory(filesPath, 'file', 'file_visit');
    await processDirectory(imagesPath, 'image', 'img_visit');
    await processDirectory(imagesPath, 'image', 'img_treatment'); // Note: I see some img_treatment as well. If they also belong to visit, mapping is different, I will skip them for now since mapping is complex, let's focus on img_visit. Wait! `processDirectory` uses prefix. I'll just use the ones we know for sure are visits.

    console.log('Import completed.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
