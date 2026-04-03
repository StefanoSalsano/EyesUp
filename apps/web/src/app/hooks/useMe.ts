import { useQuery } from '@tanstack/react-query';
import { getToken, isExpired } from '../auth/token';
import { http } from '../api/http/axios';

export interface User {
  id: number;
  email: string;
  name: string;
  surname: string;
  role: string;
  avatar?: string;
  build?: {
    id: number;
    templateVersionId: number | null;
  } | null;
  [key: string]: unknown; // Catch-all for other potential fields
}

export function useMe() {
  const token = getToken();
  const enabled = !!token && !isExpired(token);

  return useQuery<User>({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await http.get('/auth/me');
      return data;
    },
    enabled,
    retry: false,
  });
}
