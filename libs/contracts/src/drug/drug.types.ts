export interface DrugResponseDto {
  id: number;
  name: string;
  brand?: string | null;
  purpose?: string | null;
  dosage?: string | null;
  pharmaceuticalForm?: string | null;
  activeIngredient?: string | null;
  excipients?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}
