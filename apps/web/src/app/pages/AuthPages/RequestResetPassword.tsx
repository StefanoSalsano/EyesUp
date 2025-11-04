import PageMeta from "../../components/common/PageMeta";
import AuthLayout from "./AuthPageLayout";
import RequestResetPasswordForm from '../../components/auth/RequestResetPasswordForm';

export default function RequestResetPassword() {
  return (
    <>
      <PageMeta
        title="EyesUP"
        description="Resetta password"
      />
      <AuthLayout>
        <RequestResetPasswordForm />
      </AuthLayout>
    </>
  );
}
