import { AxiosError } from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Label from '../form/Label';
import Input from '../form/input/InputField';
import Button from '../ui/button/Button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { notifyHelper } from '../../helpers/notify.helper';
import { http } from '../../api/http/axios';
import { useState } from 'react';
import Switch from '../form/switch/Switch';
import { useTranslation } from 'react-i18next';

export default function ResetPasswordForm() {
  const [showPasswords, setShowPasswords] = useState(false);
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const { t } = useTranslation();

  const resetPasswordSchema = z
    .object({
      password: z.string().min(8, t('validation:pswMinCharacters', { value: 8 })),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      path: ['confirmPassword'],
      message: t('validation:pswNotMatch'),
    });

  type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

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
      };
      await http.post('/auth/reset', payload);
    },
    onSuccess: async () => {
      notifyHelper.success(t('auth:reset.title'), t('auth:reset.success'));
      navigate('/signin');
    },
    onError: (err: unknown) => {
      const axiosErr = err as AxiosError<{ message?: string | string[] }>;
      let msg = axiosErr?.response?.data?.message;
      if (Array.isArray(msg)) msg = msg[0];

      notifyHelper.error(t('auth:reset.error'), msg || t('validation:unexpectedError'));
    },
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    await loginMutation.mutateAsync(data);
  };

  if (!token) return <p>{t('auth:invalidToken')}</p>;

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800 dark:text-white/90">
              {t('auth:updatePsw')}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('auth:addNewPsw')}</p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label>
                    {t('forms:auth.password.label')} <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPasswords ? 'text' : 'password'}
                      placeholder={t('forms:auth.password.placeholder')}
                      {...register('password')}
                      aria-invalid={!!errors.password}
                      error={!!errors.password}
                    />
                  </div>
                  {errors.password && (
                    <p className="text-error-500 mt-1 text-sm">{errors.password.message}</p>
                  )}
                </div>
                <div>
                  <Label>
                    {t('forms:auth.confirmPsw.label')} <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPasswords ? 'text' : 'password'}
                      placeholder={t('forms:auth.confirmPsw.placeholder')}
                      {...register('confirmPassword')}
                      aria-invalid={!!errors.confirmPassword}
                      error={!!errors.confirmPassword}
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-error-500 mt-1 text-sm">{errors.confirmPassword.message}</p>
                  )}
                </div>
                {errors.root?.message && (
                  <div className="bg-error-50 text-error-700 dark:bg-error-900/20 dark:text-error-300 rounded-md p-3 text-sm">
                    {errors.root.message}
                  </div>
                )}
                <Switch
                  label={t('auth:showPassword')}
                  defaultChecked={showPasswords}
                  onChange={setShowPasswords}
                />
                <Button
                  className="w-full"
                  size="sm"
                  type={'submit'}
                  disabled={isSubmitting || loginMutation.isPending}
                >
                  {t('auth:updatePswCta')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
