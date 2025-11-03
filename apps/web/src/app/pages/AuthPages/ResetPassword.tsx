import PageMeta from "../../components/common/PageMeta";
import AuthLayout from "./AuthPageLayout";
import ResetPasswordForm from '../../components/auth/ResetPasswordForm';

export default function ResetPassword() {
  return (
    <>
      <PageMeta
        title="EyesUP"
        description="Resetta password"
      />
      <AuthLayout>
        <ResetPasswordForm />
      </AuthLayout>
    </>
  );
}
