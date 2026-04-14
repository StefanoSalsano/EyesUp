import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageMeta from '../../components/common/PageMeta';
import AuthLayout from './AuthPageLayout';
import { useConfirmEmailChange } from '@fe/app/hooks/useProfile';
import { ROUTES } from '@fe/app/router/routes';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import Button from '../../components/ui/button/Button';
import { clearTokens } from '@fe/app/auth/token';

export default function ConfirmEmailChange() {
  const { t } = useTranslation(['auth']);
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirmMutation = useConfirmEmailChange();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    confirmMutation.mutate(token, {
      onSuccess: async () => {
        // 1. Pulisce la sessione locale
        clearTokens();

        // 2. Invalida le query dell'utente
        await queryClient.invalidateQueries({ queryKey: ['me'] });
        await queryClient.resetQueries({ queryKey: ['me'] });

        // 3. Notifica e reindirizza al login
        notifyHelper.success(t('auth:confirmEmail.title'), t('auth:confirmEmail.success'));
        navigate(ROUTES.SIGNIN, { replace: true });
      },
      onError: () => {
        setStatus('error');
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, t]);

  return (
    <>
      <PageMeta title={t('auth:confirmEmail.title')} description={t('auth:confirmEmail.description')} />
      <AuthLayout>
        <div className="text-center">
          {status === 'loading' && (
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="border-brand-500 h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"></div>
              <p className="text-gray-600 dark:text-gray-400">{t('auth:confirmEmail.loading')}</p>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/10">
                <svg
                  className="h-10 w-10 text-red-600 dark:text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                {t('auth:confirmEmail.error.title')}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">{t('auth:confirmEmail.error.message')}</p>
              <Button onClick={() => navigate(ROUTES.SIGNIN)} variant="outline" className="w-full">
                {t('auth:confirmEmail.error.cta')}
              </Button>
            </div>
          )}
        </div>
      </AuthLayout>
    </>
  );
}
