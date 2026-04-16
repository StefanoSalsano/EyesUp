import { http } from './http/axios';
import { AuditLogResponseDto, Pagination } from '@eyesup/contracts';

export const getAuditLogsApi = async ({
  page = 1,
  limit = 20,
}: {
  page?: number;
  limit?: number;
}): Promise<Pagination<AuditLogResponseDto>> => {
  const { data } = await http.get<Pagination<AuditLogResponseDto>>('/audit-logs', {
    params: { page, limit },
  });
  return data;
};
