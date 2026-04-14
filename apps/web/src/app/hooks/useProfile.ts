import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '../api/http/axios';
import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2, 'validation.nameMin').max(100),
  surname: z.string().min(2, 'validation.nameMin').max(100),
  email: z.email('validation.emailInvalid'),
});

export const updatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.currentRequired'),
    newPassword: z.string().min(8, 'validation.newMin'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'validation.mismatch',
    path: ['confirmPassword'],
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;

export function useUpdateProfile() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateProfileInput) => {
      const { data } = await http.post('/auth/profile', payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: async (payload: Omit<UpdatePasswordInput, 'confirmPassword'>) => {
      const { data } = await http.post('/auth/password', payload);
      return data;
    },
  });
}

export function useCheckEmail() {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data } = await http.post<{ available: boolean }>('/auth/check-email', { email });
      return data;
    },
  });
}

export function useConfirmEmailChange() {
  return useMutation({
    mutationFn: async (token: string) => {
      const { data } = await http.post<{
        ok: boolean;
        email: string;
      }>('/auth/confirm-email-change', { token });
      return data;
    },
  });
}
