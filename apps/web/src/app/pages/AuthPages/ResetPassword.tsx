import PageMeta from "../../components/common/PageMeta";
import AuthLayout from "./AuthPageLayout";
import ResetPasswordForm from '../../components/auth/ResetPasswordForm';

export default function RequestResetPassword() {
  return (
    <>
      <PageMeta
        title="EyesUP"
        description="Reset password"
      />
      <AuthLayout>
        <ResetPasswordForm />
      </AuthLayout>
    </>
  );
}
