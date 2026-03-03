import { useQuery } from '@tanstack/react-query';
import { VisitFileResponseDto } from '@eyesup/contracts';
import { getVisitFilesApi } from '../api/visits.api';

export const useVisitFiles = (visitId: number) => {
    return useQuery<VisitFileResponseDto[]>({
        queryKey: ['visit_files', visitId],
        queryFn: () => getVisitFilesApi(String(visitId)),
        enabled: !!visitId && !isNaN(visitId),
    });
};
