import { Link, useNavigate } from 'react-router-dom';
import Label from '../form/Label';
import Input from '../form/input/InputField';
import Button from '../ui/button/Button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { notifyHelper } from '../../helpers/notify.helper';
import { http } from '../../api/http/axios';
import { useTranslation } from 'react-i18next';
import { AxiosError } from 'axios';

export default function RequestResetPasswordForm() {
  const navigate = useNavigate();
  const { t } = useTranslation(['auth', 'validation']);

  const requestResetPasswordSchema = z.object({
    email: z.string().min(1, t('validation:required')).email(t('validation:invalidEmail')),
  });
  type RequestResetPasswordInput = z.infer<typeof requestResetPasswordSchema>;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RequestResetPasswordInput>({
    resolver: zodResolver(requestResetPasswordSchema),
    defaultValues: { email: '' },
    mode: 'onSubmit',
  });

  const loginMutation = useMutation({
    mutationFn: async (payload: RequestResetPasswordInput) => {
      await http.post('/auth/request-reset', payload);
    },
    onSuccess: async () => {
      notifyHelper.success(t('requestReset.success.title'), t('requestReset.success.message'));
      navigate('/signin');
    },
    onError: (err: unknown) => {
      const axiosErr = err as AxiosError<{ message?: string | string[] }>;
      
      // Se il backend restituisce 404 (NotFoundException), è l'email non presente
      if (axiosErr.response?.status === 404) {
        setError('email', { type: 'manual', message: t('requestReset.error.userNotFound') });
        return;
      }

      let msg = axiosErr?.response?.data?.message;
      if (Array.isArray(msg)) msg = msg[0];

      notifyHelper.error(t('requestReset.error.title'), msg || t('requestReset.error.unknown'));
    },
  });

  const onSubmit = async (data: RequestResetPasswordInput) => {
    await loginMutation.mutateAsync(data);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800 dark:text-white/90">
              {t('requestReset.title')}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('requestReset.description')}</p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label>
                    {t('requestReset.emailLabel')} <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={'email'}
                      placeholder={t('requestReset.emailPlaceholder')}
                      {...register('email')}
                      aria-invalid={!!errors.email}
                      error={!!errors.email}
                    />
                  </div>
                  {errors.email && <p className="text-error-500 mt-1 text-sm">{errors.email.message}</p>}
                </div>
                <Button
                  className="w-full"
                  size="sm"
                  type={'submit'}
                  disabled={isSubmitting || loginMutation.isPending}
                >
                  {t('requestReset.submitCta')}
                </Button>
              </div>
            </form>
            <div className="mt-5">
              <p className="text-center text-sm font-normal text-gray-700 sm:text-start dark:text-gray-400">
                {t('requestReset.backTo')}{' '}
                <Link to="/signin" className="text-brand-500 hover:text-brand-600 dark:text-brand-400">
                  {t('requestReset.login')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
