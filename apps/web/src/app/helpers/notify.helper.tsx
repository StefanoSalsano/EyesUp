import Alert from '../components/ui/alert/Alert';
import toast, { Toast } from 'react-hot-toast';
import { ReactNode } from 'react';

type ToastContainerProps = {
  t: Toast;
  children: ReactNode;
  className?: string;
};

const ToastContainer = ({ t, children, className = '' }: ToastContainerProps) => {
  return (
    <div
      className={[
        'pointer-events-auto drop-shadow-lg will-change-transform',
        t.visible ? 'animate-toast-in-right' : 'animate-toast-out-right',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
};

export const notifyHelper = {
  info: (title: string, message: string) => {
    toast.custom(
      (t) => (
        <ToastContainer t={t}>
          <Alert variant="info" title={title} message={message} />
        </ToastContainer>
      ),
      { position: 'top-right', duration: 3000 },
    );
  },
  success: (title: string, message: string) => {
    toast.custom(
      (t) => (
        <ToastContainer t={t}>
          <Alert variant="success" title={title} message={message} />
        </ToastContainer>
      ),
      { position: 'top-right', duration: 3000 },
    );
  },
  warning: (title: string, message: string) => {
    toast.custom(
      (t) => (
        <ToastContainer t={t}>
          <Alert variant="warning" title={title} message={message} />
        </ToastContainer>
      ),
      { position: 'top-right', duration: 3000 },
    );
  },
  error: (title: string, message: string) => {
    toast.custom(
      (t) => (
        <ToastContainer t={t}>
          <Alert variant="error" title={title} message={message} />
        </ToastContainer>
      ),
      { position: 'top-right', duration: 3000 },
    );
  },
};
