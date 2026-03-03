import PageMeta from '../../components/common/PageMeta';
import AuthLayout from './AuthPageLayout';
import SignInForm from '../../components/auth/SignInForm';

export default function SignIn() {
  return (
    <>
      <PageMeta
        title="EyesUP"
        description="Accedi al tuo account EyesUP per gestire dashboard, pazienti e trattamenti."
      />
      <AuthLayout>
        <SignInForm />
      </AuthLayout>
    </>
  );
}
