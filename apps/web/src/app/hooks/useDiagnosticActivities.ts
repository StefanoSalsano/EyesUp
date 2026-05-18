import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import {
  createDiagnosticActivityApi,
  fetchDiagnosticActivitiesApi,
  updateDiagnosticActivityApi,
  getDiagnosticActivityFilesApi,
  deleteDiagnosticActivityFileApi,
  deleteDiagnosticActivityApi,
} from '../api/diagnostic-activities.api';
import {
  Pagination,
  DiagnosticActivityResponseDto,
  DiagnosticActivityFileResponseDto,
} from '@eyesup/contracts';

interface UseDiagnosticActivitiesProps {
  patientId: number;
  limit?: number;
  enabled?: boolean;
}

export function useDiagnosticActivities({
  patientId,
  limit = 20,
  enabled = true,
}: UseDiagnosticActivitiesProps) {
  return useInfiniteQuery<Pagination<DiagnosticActivityResponseDto>, Error>({
    queryKey: ['diagnostic-activities', patientId, limit],
    queryFn: ({ pageParam = 1 }) =>
      fetchDiagnosticActivitiesApi({ patientId, page: pageParam as number, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { currentPage, pageCount } = lastPage.meta;
      if (pageCount && currentPage < pageCount) return currentPage + 1;
      return undefined;
    },
    enabled: !!patientId && enabled,
  });
}

export function useCreateDiagnosticActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDiagnosticActivityApi,
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['diagnostic-activities', (variables as { patientId: number }).patientId],
      });
    },
  });
}

export function useUpdateDiagnosticActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: Partial<DiagnosticActivityResponseDto> }) =>
      updateDiagnosticActivityApi(id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['diagnostic-activities'] });
    },
  });
}

export function useDeleteDiagnosticActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteDiagnosticActivityApi(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['diagnostic-activities'] });
    },
  });
}

export function useDiagnosticActivityFiles(activityId?: string) {
  return useQuery<DiagnosticActivityFileResponseDto[], Error>({
    queryKey: ['diagnosticActivityFiles', activityId],
    queryFn: () => (activityId ? getDiagnosticActivityFilesApi(activityId) : Promise.resolve([])),
    enabled: !!activityId,
  });
}

export function useDeleteDiagnosticActivityFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      activityId,
      fileId,
    }: {
      activityId: string | number;
      fileId: number;
    }) => deleteDiagnosticActivityFileApi(activityId, fileId),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['diagnosticActivityFiles', variables.activityId.toString()],
      });
    },
  });
}
