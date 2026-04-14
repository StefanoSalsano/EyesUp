import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import {
  updateProfileSchema,
  UpdateProfileInput,
  useUpdateProfile,
  useCheckEmail,
} from '@fe/app/hooks/useProfile';
import { useMe } from '@fe/app/hooks/useMe';
import Label from '../../../components/form/Label';
import Input from '../../../components/form/input/InputField';
import Button from '../../../components/ui/button/Button';
import { useEffect, useRef } from 'react';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { isAxiosError } from 'axios';

export function ProfileDataForm({ onSuccess }: { onSuccess?: () => void }) {
  const { t } = useTranslation('profile');
  const { data: user, isLoading: isLoadingMe } = useMe();
  const mutation = useUpdateProfile();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    setError,
    clearErrors,
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: '', email: '', surname: '' },
  });

  const emailValue = watch('email');
  const emailErrorType = errors.email?.type;
  const { mutateAsync: checkEmail } = useCheckEmail();
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (user) {
      setValue('name', user.name);
      setValue('email', user.email);
      setValue('surname', user.surname);
    }
  }, [user, setValue]);

  useEffect(() => {
    if (!emailValue || !user || emailValue === user.email) {
      if (emailErrorType === 'server') {
        clearErrors('email');
      }
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      // Basic format check before hitting API so we don't spam for "a@"
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
        try {
          const res = await checkEmail(emailValue);
          if (!res.available) {
            setError('email', { type: 'server', message: 'dataForm.messages.emailInUse' });
          } else {
            clearErrors('email');
          }
        } catch {
          // ignore network errors for real-time validation
        }
      }
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [emailValue, user, emailErrorType, checkEmail, setError, clearErrors]);

  const onSubmit = async (data: UpdateProfileInput) => {
    try {
      const isEmailChanged = data.email !== user?.email;
      await mutation.mutateAsync(data);

      if (isEmailChanged) {
        notifyHelper.success(t('dataForm.title'), t('dataForm.messages.emailChangeInitiated'));
      } else {
        notifyHelper.success(t('dataForm.title'), t('dataForm.messages.success'));
      }
      onSuccess?.();
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 409) {
        setError('email', { type: 'server', message: 'dataForm.messages.emailInUse' });
      } else {
        notifyHelper.error(t('dataForm.title'), t('dataForm.messages.error'));
      }
    }
  };

  if (isLoadingMe) {
    return <div className="h-64 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800"></div>;
  }

  return (
    <div className="w-full">
      <div className="pb-3 lg:pb-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            <div className="sm:col-span-2 lg:col-span-1">
              <Label>{t('dataForm.labels.name')}</Label>
              <Input
                type="text"
                {...register('name')}
                placeholder={t('dataForm.placeholders.name')}
                error={!!errors.name}
              />
              {errors.name && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.name.message as string)}</p>
              )}
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <Label>{t('dataForm.labels.surname')}</Label>
              <Input
                type="text"
                {...register('surname')}
                placeholder={t('dataForm.placeholders.surname')}
                error={!!errors.surname}
              />
              {errors.surname && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.surname.message as string)}</p>
              )}
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <Label>{t('dataForm.labels.email')}</Label>
              <Input
                type="email"
                {...register('email')}
                placeholder={t('dataForm.placeholders.email')}
                error={!!errors.email}
              />
              {errors.email && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.email.message as string)}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label>{t('dataForm.labels.role')}</Label>
              <div className="mt-1 flex items-center gap-3">
                <span className="bg-brand-50 text-brand-700 ring-brand-700/10 dark:bg-brand-500/10 dark:text-brand-400 dark:ring-brand-500/20 inline-flex items-center rounded-md px-2 py-1 text-xs font-medium capitalize ring-1 ring-inset">
                  {user?.role || '...'}
                </span>
                <span className="text-xs text-gray-400">{t('dataForm.messages.roleReadOnly')}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-6 dark:border-gray-800">
            <Button type="submit" size="sm" disabled={mutation.isPending || !!errors.email} className="px-6">
              {mutation.isPending ? t('dataForm.buttons.saving') : t('dataForm.buttons.save')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
