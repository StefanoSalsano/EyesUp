import { IsOptional, IsString, MinLength, IsNotEmpty } from 'class-validator';

export class CreateDrugDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    name!: string;

    @IsOptional()
    @IsString()
    brand?: string;

    @IsOptional()
    @IsString()
    purpose?: string;

    @IsOptional()
    @IsString()
    dosage?: string;

    @IsOptional()
    @IsString()
    pharmaceuticalForm?: string;

    @IsOptional()
    @IsString()
    activeIngredient?: string;

    @IsOptional()
    @IsString()
    excipients?: string;

    @IsOptional()
    @IsString()
    notes?: string;
}
