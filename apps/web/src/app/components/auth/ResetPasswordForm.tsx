import { useNavigate, useSearchParams } from 'react-router-dom';
import Label from '../form/Label';
import Input from '../form/input/InputField';
import Button from '../ui/button/Button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { notify } from '../../helpers/notify';
import { http } from '../../api/http/axios';
import { EyeCloseIcon, EyeIcon } from '../../icons';
import { useState } from 'react';

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'La password deve avere almeno 8 caratteri'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Le password non coincidono',
  });

type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onSubmit',
  });

  const loginMutation = useMutation({
    mutationFn: async (data: ResetPasswordInput) => {
      const payload = {
        token,
        newPassword: data.password,
      }
      await http.post('/auth/reset', payload);
    },
    onSuccess: async () => {
      notify.success('Reset password', 'Link inviato correttamente');
      navigate('/signin');
    },
    onError: (err: unknown) => {
      const anyErr = err as { response?: { data?: any } };
      const msg = anyErr?.response?.data?.message;
      notify.error('Reset password error', msg);
    },
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    await loginMutation.mutateAsync(data);
  };

  if (!token) return <p>Token mancante o non valido.</p>;

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800 dark:text-white/90">
              Aggiorna la password
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Inserisci la nuova password.
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label>
                    Password <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Inserisci la nuova password"
                      {...register("password")}
                      aria-invalid={!!errors.password}
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute top-1/2 right-4 z-30 -translate-y-1/2 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                      ) : (
                        <EyeCloseIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                      )}
                    </span>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-sm text-error-500">
                      {errors.password.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label>
                    Password <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Conferma la nuova password"
                      {...register("confirmPassword")}
                      aria-invalid={!!errors.confirmPassword}
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute top-1/2 right-4 z-30 -translate-y-1/2 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                      ) : (
                        <EyeCloseIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                      )}
                    </span>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-sm text-error-500">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>
                {errors.root?.message && (
                  <div className="p-3 text-sm rounded-md bg-error-50 text-error-700 dark:bg-error-900/20 dark:text-error-300">
                    {errors.root.message}
                  </div>
                )}
                <Button
                  className="w-full"
                  size="sm"
                  type={'submit'}
                  disabled={isSubmitting || loginMutation.isPending}
                >
                  Aggiorna Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
