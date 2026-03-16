import { http } from './http/axios';
import { DrugResponseDto, Pagination } from '@eyesup/contracts';

export type CreateDrugPayload = Omit<DrugResponseDto, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateDrugPayload = Partial<CreateDrugPayload>;

export async function fetchDrugsApi(
    page: number,
    limit = 20,
    filters?: { search?: string },
): Promise<Pagination<DrugResponseDto>> {
    const res = await http.get<Pagination<DrugResponseDto>>('/drugs', {
        params: { page, limit, ...filters },
    });
    return res.data;
}

export async function getDrugByIdApi(id: string): Promise<DrugResponseDto> {
    const res = await http.get<DrugResponseDto>(`/drugs/${id}`);
    return res.data;
}

export async function createDrugApi(payload: CreateDrugPayload): Promise<DrugResponseDto> {
    const res = await http.post<DrugResponseDto>('/drugs', payload);
    return res.data;
}

export async function updateDrugApi(payload: UpdateDrugPayload, id: string): Promise<DrugResponseDto> {
    const res = await http.patch<DrugResponseDto>(`/drugs/${id}`, payload);
    return res.data;
}

export async function deleteDrugApi(id: string): Promise<DrugResponseDto> {
    const res = await http.delete<DrugResponseDto>(`/drugs/${id}`);
    return res.data;
}
