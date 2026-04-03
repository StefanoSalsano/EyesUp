import { PrismaClient } from '@prisma/client';

export async function seedDrugs(prisma: PrismaClient) {
    console.log('🌱 Seeding drugs...');

    const drugs = [
        {
            id: 1,
            seq: 1,
            name: 'Eylea',
            shortname: 'AFL',
            brand: 'Bayer / Regeneron',
            activeIngredient: 'Aflibercept',
            purpose: 'Trattamento della degenerazione maculare neovascolare correlata all\'età (AMD), edema maculare secondario a occlusione venosa retinica (RVO), edema maculare diabetico (DME).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '2 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        },
        {
            id: 2,
            seq: 2,
            name: 'Avastin',
            shortname: 'BVZ',
            brand: 'Roche / Genentech',
            activeIngredient: 'Bevacizumab',
            purpose: 'Utilizzato off-label in oftalmologia per il trattamento di patologie retiniche neovascolari (AMD, DME, RVO).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale (preparazione galenica da flacone per uso endovenoso)',
            dosage: 'Solitamente 1.25 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF (off-label per uso oftalmico).',
        },
        {
            id: 3,
            seq: 3,
            name: 'Ozurdex',
            shortname: 'DEX',
            brand: 'Allergan / AbbVie',
            activeIngredient: 'Dex',
            purpose: 'Trattamento dell\'edema maculare secondario a occlusione di branca o centrale della vena retinica (BRVO/CRVO), edema maculare diabetico, e uveite non infettiva del segmento posteriore.',
            pharmaceuticalForm: 'Impianto intravitreale',
            dosage: '700 microgrammi',
            notes: 'Corticosteroide.',
        },
        {
            id: 4,
            seq: 0,
            name: 'Lucentis',
            shortname: 'RBZ',
            brand: 'Novartis / Genentech',
            activeIngredient: 'Ranibizumab',
            purpose: 'Trattamento della degenerazione maculare neovascolare (essudativa) correlata all\'età (AMD), edema maculare diabetico (DME), e altre patologie retiniche.',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '0.5 mg (o 0.3 mg) per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        },
        {
            id: 5,
            seq: 4,
            name: 'Iluvien',
            shortname: 'FA',
            brand: 'Alimera Sciences',
            activeIngredient: 'Fluocinolone Acetonide',
            purpose: 'Trattamento della compromissione della vista associata a edema maculare diabetico (DME) cronico, o prevenzione di recidive di uveite non infettiva.',
            pharmaceuticalForm: 'Impianto intravitreale',
            dosage: '190 microgrammi',
            notes: 'Corticosteroide.',
        },
        {
            id: 6,
            seq: 5,
            name: 'MVASI',
            shortname: 'BS',
            brand: 'Amgen',
            activeIngredient: 'Bevacizumab (BS)',
            purpose: 'Biosimilare di Avastin. Utilizzato off-label in oftalmologia per patologie neovascolari.',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale (off-label)',
            dosage: 'Solitamente 1.25 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF (biosimilare).',
        },
        {
            id: 7,
            seq: 6,
            name: 'Beovu',
            shortname: 'BR',
            brand: 'Novartis',
            activeIngredient: 'Brolucizumab',
            purpose: 'Trattamento della degenerazione maculare neovascolare (essudativa) correlata all\'età (AMD) e edema maculare diabetico (DME).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '6 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        },
        {
            id: 8,
            seq: 7,
            name: 'Vabysmo',
            shortname: 'FR',
            brand: 'Roche',
            activeIngredient: 'Faricimab',
            purpose: 'Trattamento per degenerazione maculare neovascolare legato all\'età e l\'edema maculare diabetico.',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '6 mg',
            notes: 'Farmaco bispecifico anti-VEGF e anti-Ang-2.',
        }
    ];

    for (const drug of drugs) {
        await prisma.drug.upsert({
            where: { id: drug.id },
            create: drug,
            update: drug,
        });
    }

    await prisma.$executeRawUnsafe(`
        SELECT setval(
            pg_get_serial_sequence('drugs','id'),
            COALESCE((SELECT MAX(id) FROM drugs), 1),
            COALESCE((SELECT MAX(id) FROM drugs) IS NOT NULL, false)
        );
    `);

    console.log('✅ Drugs seeded');
}
