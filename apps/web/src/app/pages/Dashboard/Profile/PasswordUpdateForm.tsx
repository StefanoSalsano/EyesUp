import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updatePasswordSchema, UpdatePasswordInput, useUpdatePassword } from '@fe/app/hooks/useProfile';
import Label from '../../../components/form/Label';
import Input from '../../../components/form/input/InputField';
import Button from '../../../components/ui/button/Button';
import { EyeCloseIcon, EyeIcon } from '../../../icons';
import { useState } from 'react';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { useTranslation } from 'react-i18next';
import { isAxiosError } from 'axios';

export function PasswordUpdateForm({ onSuccess }: { onSuccess?: () => void }) {
  const { t } = useTranslation('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const mutation = useUpdatePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setError,
  } = useForm<UpdatePasswordInput>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (data: UpdatePasswordInput) => {
    try {
      await mutation.mutateAsync({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      notifyHelper.success(t('passwordForm.title'), t('passwordForm.messages.success'));
      reset(); // pulisci i campi dopo un successo
      onSuccess?.();
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 403) {
        setError('currentPassword', { type: 'server', message: 'passwordForm.messages.incorrect' });
      } else {
        notifyHelper.error(t('passwordForm.title'), t('passwordForm.messages.error'));
      }
    }
  };

  return (
    <div className="w-full">
      <div className="pb-3 lg:pb-4">
        <p className="mt-1 text-sm text-gray-500">{t('passwordForm.description')}</p>
      </div>

      <div className="">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            <div className="max-w-md sm:col-span-2">
              <Label>
                {t('passwordForm.labels.current')} <span className="text-error-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showCurrentPassword ? 'text' : 'password'}
                  {...register('currentPassword')}
                  placeholder={t('passwordForm.placeholders.current')}
                  error={!!errors.currentPassword}
                />
                <span
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute top-1/2 right-4 z-30 -translate-y-1/2 cursor-pointer"
                >
                  {showCurrentPassword ? (
                    <EyeIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                  ) : (
                    <EyeCloseIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                  )}
                </span>
              </div>
              {errors.currentPassword && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.currentPassword.message as string)}</p>
              )}
            </div>

            <div className="col-span-1 max-w-md">
              <Label>
                {t('passwordForm.labels.new')} <span className="text-error-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? 'text' : 'password'}
                  {...register('newPassword')}
                  placeholder={t('passwordForm.placeholders.new')}
                  error={!!errors.newPassword}
                />
                <span
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute top-1/2 right-4 z-30 -translate-y-1/2 cursor-pointer"
                >
                  {showNewPassword ? (
                    <EyeIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                  ) : (
                    <EyeCloseIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
                  )}
                </span>
              </div>
              {errors.newPassword && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.newPassword.message as string)}</p>
              )}
            </div>

            <div className="col-span-1 max-w-md">
              <Label>
                {t('passwordForm.labels.confirm')} <span className="text-error-500">*</span>
              </Label>
              <Input
                type={showNewPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                placeholder={t('passwordForm.placeholders.confirm')}
                error={!!errors.confirmPassword}
              />
              {errors.confirmPassword && (
                <p className="text-error-500 mt-2 text-sm">{t(errors.confirmPassword.message as string)}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-6 dark:border-gray-800">
            <Button type="submit" size="sm" disabled={mutation.isPending} className="px-6">
              {mutation.isPending ? t('passwordForm.buttons.saving') : t('passwordForm.buttons.update')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
