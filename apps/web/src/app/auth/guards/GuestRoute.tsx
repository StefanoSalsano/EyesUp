import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken, isExpired } from '../token';
import { useAuth } from '../../context/AuthContext';

export default function GuestRoute() {
  const { isAuthenticated, logout } = useAuth();
  const location = useLocation();

  const token = getToken();
  if (token && isExpired(token)) {
    // token presente ma scaduto: ripulisci e resta su guest
    logout();
  }

  if (isAuthenticated) {
    const from = (location.state as any)?.from?.pathname || '/';
    return <Navigate to={from} replace />;
  }

  return <Outlet />;
}
