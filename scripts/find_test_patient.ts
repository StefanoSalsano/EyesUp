import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    // Find visit IDs that have files
    const files = await prisma.visitFile.findMany({
        where: { type: 'file' },
        select: { visitId: true }
    });
    const visitIdsWithFiles = Array.from(new Set(files.map(f => f.visitId)));

    // Find visit IDs that have both files and images
    const dualVisits = await prisma.visitFile.findMany({
        where: {
            visitId: { in: visitIdsWithFiles },
            type: 'image'
        },
        include: {
            visit: {
                include: {
                    patient: true
                }
            }
        },
        take: 10
    });

    if (dualVisits.length === 0) {
        console.log('No visits found with both images and files (based on DB records).');
        // Let's broaden search to find ANY visit with images since those are cooler to test
        const anyImages = await prisma.visitFile.findMany({
            where: { type: 'image' },
            include: { visit: { include: { patient: true } } },
            take: 5
        });
        if (anyImages.length > 0) {
            console.log('\nFound visits with only images:');
            anyImages.forEach(img => {
                console.log(`- Patient: ${img.visit.patient.name} ${img.visit.patient.surname} (ID: ${img.visit.patient.id})`);
                console.log(`  - Visit ID: ${img.visitId}`);
                console.log(`  - URL: /dashboard/patients/${img.visit.patient.id}/visits/${img.visitId}`);
            });
        }
        return;
    }

    console.log('--- FOUND VISITS WITH BOTH IMAGES AND FILES ---');
    const seenVisits = new Set();
    dualVisits.forEach(f => {
        if (!seenVisits.has(f.visitId)) {
            console.log(`- Patient: ${f.visit.patient.name} ${f.visit.patient.surname} (ID: ${f.visit.patient.id})`);
            console.log(`  - Visit ID: ${f.visitId}`);
            console.log(`  - URL: /dashboard/patients/${f.visit.patient.id}/visits/${f.visitId}`);
            seenVisits.add(f.visitId);
        }
    });
}

main().catch(console.error).finally(() => prisma.$disconnect());
