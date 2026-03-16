import { PrismaClient } from '@prisma/client';

export async function seedDrugs(prisma: PrismaClient) {
    console.log('🌱 Seeding drugs...');

    const drugs = [
        {
            name: 'Lucentis',
            brand: 'Novartis / Genentech',
            activeIngredient: 'Ranibizumab',
            purpose: 'Trattamento della degenerazione maculare neovascolare (essudativa) correlata all\'età (AMD), edema maculare diabetico (DME), e altre patologie retiniche.',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '0.5 mg (o 0.3 mg) per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        },
        {
            name: 'Avastin',
            brand: 'Roche / Genentech',
            activeIngredient: 'Bevacizumab',
            purpose: 'Utilizzato off-label in oftalmologia per il trattamento di patologie retiniche neovascolari (AMD, DME, RVO).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale (preparazione galenica da flacone per uso endovenoso)',
            dosage: 'Solitamente 1.25 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF (off-label per uso oftalmico).',
        },
        {
            name: 'Eylea',
            brand: 'Bayer / Regeneron',
            activeIngredient: 'Aflibercept',
            purpose: 'Trattamento della degenerazione maculare neovascolare correlata all\'età (AMD), edema maculare secondario a occlusione venosa retinica (RVO), edema maculare diabetico (DME).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '2 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        },
        {
            name: 'Ozurdex',
            brand: 'Allergan / AbbVie',
            activeIngredient: 'Desametasone',
            purpose: 'Trattamento dell\'edema maculare secondario a occlusione di branca o centrale della vena retinica (BRVO/CRVO), edema maculare diabetico, e uveite non infettiva del segmento posteriore.',
            pharmaceuticalForm: 'Impianto intravitreale',
            dosage: '700 microgrammi',
            notes: 'Corticosteroide.',
        },
        {
            name: 'Iluvien',
            brand: 'Alimera Sciences',
            activeIngredient: 'Fluocinolone acetonide',
            purpose: 'Trattamento della compromissione della vista associata a edema maculare diabetico (DME) cronico, o prevenzione di recidive di uveite non infettiva.',
            pharmaceuticalForm: 'Impianto intravitreale',
            dosage: '190 microgrammi',
            notes: 'Corticosteroide.',
        },
        {
            name: 'MVASI',
            brand: 'Amgen',
            activeIngredient: 'Bevacizumab-awwb',
            purpose: 'Biosimilare di Avastin. Utilizzato off-label in oftalmologia per patologie neovascolari.',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale (off-label)',
            dosage: 'Solitamente 1.25 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF (biosimilare).',
        },
        {
            name: 'Beovu',
            brand: 'Novartis',
            activeIngredient: 'Brolucizumab',
            purpose: 'Trattamento della degenerazione maculare neovascolare (essudativa) correlata all\'età (AMD) e edema maculare diabetico (DME).',
            pharmaceuticalForm: 'Soluzione iniettabile intravitreale',
            dosage: '6 mg per iniezione intravitreale',
            notes: 'Farmaco anti-VEGF.',
        }
    ];

    for (const drug of drugs) {
        await prisma.drug.create({
            data: drug,
        });
    }

    console.log('✅ Drugs seeded');
}
