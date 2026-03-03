export class VisitFileResponseDto {
    id!: number;
    visitId!: number;
    filename!: string;
    type!: string;
    path!: string;
    size?: number | null;
    createdAt!: string;
    updatedAt!: string;
}
