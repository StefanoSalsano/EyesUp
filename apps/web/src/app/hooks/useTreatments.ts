import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import {
  createTreatmentApi,
  fetchTreatmentsApi,
  updateTreatmentApi,
  getTreatmentFilesApi,
  deleteTreatmentFileApi,
  deleteTreatmentApi,
} from '../api/treatments.api';
import { Pagination, TreatmentResponseDto, TreatmentFileResponseDto } from '@eyesup/contracts';
import { APPOINTMENTS_CALENDAR_QUERY_KEY } from './useCalendar';

interface UseTreatmentsProps {
  patientId: number;
  limit?: number;
  enabled?: boolean;
}

export function useTreatments({ patientId, limit = 20, enabled = true }: UseTreatmentsProps) {
  return useInfiniteQuery<Pagination<TreatmentResponseDto>, Error>({
    queryKey: ['treatments', patientId, limit],
    queryFn: ({ pageParam = 1 }) =>
      fetchTreatmentsApi({
        patientId,
        page: pageParam as number,
        limit,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: Pagination<TreatmentResponseDto>) => {
      const { currentPage, pageCount } = lastPage.meta;
      if (pageCount && currentPage < pageCount) {
        return currentPage + 1;
      }
      return undefined;
    },
    enabled: !!patientId && enabled,
  });
}

export function useCreateTreatment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTreatmentApi,
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['treatments', variables.patientId] });
      await queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
}

export function useUpdateTreatment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TreatmentResponseDto> }) =>
      updateTreatmentApi(id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['treatments'] });
      await queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
}

export function useDeleteTreatment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTreatmentApi(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['treatments'] });
      await queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
}

export function useTreatmentFiles(treatmentId?: string) {
  return useQuery<TreatmentFileResponseDto[], Error>({
    queryKey: ['treatmentFiles', treatmentId],
    queryFn: () => treatmentId ? getTreatmentFilesApi(treatmentId) : Promise.resolve([]),
    enabled: !!treatmentId,
  });
}

export function useDeleteTreatmentFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ treatmentId, fileId }: { treatmentId: string | number; fileId: number }) =>
      deleteTreatmentFileApi(treatmentId, fileId),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['treatmentFiles', variables.treatmentId.toString()] });
    },
  });
}
