import PageMeta from '../../components/common/PageMeta';
import AuthLayout from './AuthPageLayout';
import RequestResetPasswordForm from '../../components/auth/RequestResetPasswordForm';
import { useTranslation } from 'react-i18next';

export default function RequestResetPassword() {
  const { t } = useTranslation('auth');

  return (
    <>
      <PageMeta title="EyesUP" description={t('requestReset.pageTitle')} />
      <AuthLayout>
        <RequestResetPasswordForm />
      </AuthLayout>
    </>
  );
}
