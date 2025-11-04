import { useQuery } from '@tanstack/react-query';
import { getToken, isExpired } from '../auth/token';
import { http } from '../api/http/axios';

export function useMe() {
  const token = getToken();
  const enabled = !!token && !isExpired(token);

  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await http.get('/me');
      return data;
    },
    enabled,
  });
}
