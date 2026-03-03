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

const requestResetPasswordSchema = z.object({
  email: z.email(),
});
type RequestResetPasswordInput = z.infer<typeof requestResetPasswordSchema>;

export default function RequestResetPasswordForm() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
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
      notifyHelper.success('Reset password', 'Link inviato correttamente');
      navigate('/signin');
    },
    onError: (err: unknown) => {
      const anyErr = err as { response?: { data?: { message?: string } } };
      const msg = anyErr?.response?.data?.message;
      notifyHelper.error('Reset password error', msg ?? 'Errore sconosciuto');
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
              Hai dimenticato la password?
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Inserisci l'indirizzo email associato al tuo account e ti invieremo un link per reimpostare la
              password.
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label>
                    Email <span className="text-error-500">*</span>{' '}
                  </Label>
                  <div className="relative">
                    <Input
                      type={'email'}
                      placeholder="Inserisci la tua email"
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
                  Invia Reset Link
                </Button>
              </div>
            </form>
            <div className="mt-5">
              <p className="text-center text-sm font-normal text-gray-700 sm:text-start dark:text-gray-400">
                Torna al {''}
                <Link to="/signin" className="text-brand-500 hover:text-brand-600 dark:text-brand-400">
                  Log In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
