import { toast, ToastOptions } from 'react-toastify';
import Alert from '../components/ui/alert/Alert';

export const notify = {
  info: (title: string, message: string, options?: ToastOptions) => {
    const content = Alert({ variant: 'info', title, message });
    toast.info(content, options);
  },
  success: (title: string, message: string, options?: ToastOptions) => {
    const content = Alert({ variant: 'success', title, message });
    toast.success(content, options);
  },
  warning: (title: string, message: string, options?: ToastOptions) => {
    const content = Alert({ variant: 'warning', title, message });
    toast.warning(content, options);
  },
  error: (title: string, message: string, options?: ToastOptions) => {
    const content = Alert({ variant: 'error', title, message });
    toast.error(content, options);
  },
};
