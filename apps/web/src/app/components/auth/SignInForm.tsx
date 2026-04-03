import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EnvelopeIcon, EyeCloseIcon, EyeIcon } from '../../icons';
import Label from '../form/Label';
import Input from '../form/input/InputField';
import Checkbox from '../form/input/Checkbox';
import Button from '../ui/button/Button';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '../../api/http/axios';
import { setAccessToken, setRefreshToken } from '../../auth/token';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { AxiosError } from 'axios';

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { login } = useAuth();
  const { t } = useTranslation(['auth', 'validation']);

  const loginSchema = z.object({
    email: z.string().min(1, t('validation:required')).email(t('validation:invalidEmail')),
    password: z.string().min(8, t('validation:pswMinCharacters', { value: 8 })),
    remember: z.boolean().optional(),
  });
  type LoginInput = z.infer<typeof loginSchema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    reset,
    watch,
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
    mode: 'onSubmit',
  });

  const remember = watch('remember');

  const loginMutation = useMutation({
    mutationFn: async (payload: LoginInput) => {
      const { data } = await http.post('/auth/login', payload);
      return data as { accessToken: string; refreshToken?: string };
    },
    onSuccess: async (data) => {
      setAccessToken(data.accessToken);
      if (data.refreshToken && remember) {
        login(data.accessToken, data.refreshToken);
      } else {
        login(data.accessToken);
      }
      if (data.refreshToken && remember) setRefreshToken(data.refreshToken);
      await qc.invalidateQueries({ queryKey: ['me'] });
      reset();
      navigate('/dashboard');
    },
    onError: (err: unknown) => {
      const axiosErr = err as AxiosError<{ message?: string }>;
      const msg = axiosErr?.response?.data?.message ?? 'Credenziali non valide';
      setError('root', { type: 'server', message: msg });
    },
  });

  const onSubmit = async (data: LoginInput) => {
    await loginMutation.mutateAsync(data);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800 dark:text-white/90">
              {t('auth:title')}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('auth:subTitle')}</p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label>
                    Email <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className={'relative'}>
                    <Input
                      placeholder="name@mail.com"
                      type="text"
                      className="pl-[62px]"
                      {...register('email')}
                      aria-invalid={!!errors.email}
                      error={!!errors.email}
                    />
                    <span className="absolute top-1/2 left-0 -translate-y-1/2 border-r border-gray-200 px-3.5 py-3 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                      <EnvelopeIcon className="size-6" />
                    </span>
                  </div>
                  {errors.email && <p className="text-error-500 mt-1 text-sm">{errors.email.message}</p>}
                </div>
                <div>
                  <Label>
                    Password <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('auth:pswPlaceholder')}
                      {...register('password')}
                      aria-invalid={!!errors.password}
                      error={!!errors.password}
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
                    <p className="text-error-500 mt-1 text-sm">{errors.password.message}</p>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox id={'remember'} {...register('remember')} />
                    <span className="text-theme-sm block font-normal text-gray-700 dark:text-gray-400">
                      {t('auth:keepLogged')}
                    </span>
                  </div>
                  <Link
                    to="/reset-password"
                    className="text-brand-500 hover:text-brand-600 dark:text-brand-400 text-sm"
                  >
                    {t('auth:forgotPassword')}
                  </Link>
                </div>
                {errors.root?.message && (
                  <div className="bg-error-50 text-error-700 dark:bg-error-900/20 dark:text-error-300 rounded-md p-3 text-sm">
                    {errors.root.message}
                  </div>
                )}

                <div>
                  <Button
                    className="w-full"
                    size="sm"
                    type={'submit'}
                    disabled={isSubmitting || loginMutation.isPending}
                  >
                    {loginMutation.isPending ? t('auth:pending') : t('auth:cta')}
                  </Button>
                </div>
              </div>
            </form>

            {/*<div className="mt-5">*/}
            {/*  <p className="text-center text-sm font-normal text-gray-700 sm:text-start dark:text-gray-400">*/}
            {/*    Don&apos;t have an account? {''}*/}
            {/*    <Link to="/signup" className="text-brand-500 hover:text-brand-600 dark:text-brand-400">*/}
            {/*      Sign Up*/}
            {/*    </Link>*/}
            {/*  </p>*/}
            {/*</div>*/}
          </div>
        </div>
      </div>
    </div>
  );
}
