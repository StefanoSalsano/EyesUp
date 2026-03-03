import { redirect } from 'react-router-dom';
import { getToken, isExpired } from '@fe/app/auth/token';
import { ROUTES } from '@fe/app/router/routes';

export async function protectedLoader() {
  const token = getToken();

  if (!token || isExpired(token)) {
    throw redirect(ROUTES.SIGNIN);
  }

  return null;
}

export async function guestLoader() {
  const token = getToken();

  if (token && !isExpired(token)) {
    throw redirect(ROUTES.DASHBOARD);
  }

  return null;
}
