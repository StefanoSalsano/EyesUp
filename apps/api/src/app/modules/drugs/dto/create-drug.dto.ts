import { IsOptional, IsString, MinLength, IsNotEmpty, ValidateIf } from 'class-validator';

export class CreateDrugDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    name!: string;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    brand?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    purpose?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    dosage?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    pharmaceuticalForm?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    activeIngredient?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    excipients?: string | null;

    @IsOptional()
    @IsString()
    @ValidateIf((_, v) => v !== null)
    notes?: string | null;
}
