import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken, isExpired } from '../token';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute() {
  const { isAuthenticated, logout } = useAuth();
  const location = useLocation();

  // Se ho token scaduto → logout e porta a signin
  const token = getToken();
  if (token && isExpired(token)) {
    logout();
    return <Navigate to="/signin" replace state={{ from: location }} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
