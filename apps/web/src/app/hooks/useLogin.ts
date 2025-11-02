import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { http } from '../api/http/axios';

type LoginDto = { email: string; password: string };
type LoginResp = { accessToken: string; refreshToken: string };

export function useLogin() {
  const { login } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (dto: LoginDto) => {
      const { data } = await http.post<LoginResp>('/auth/login', dto);
      return data;
    },
    onSuccess: async ({ accessToken, refreshToken }) => {
      login(accessToken, refreshToken);       // salva token
      await qc.invalidateQueries({ queryKey: ['me'] }); // bootstrap fresh
    },
  });
}
