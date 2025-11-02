// access
export const getAccessToken = () => localStorage.getItem('access_token');
export const setAccessToken = (t: string) => localStorage.setItem('access_token', t);

// refresh
export const getRefreshToken = () => localStorage.getItem('refresh_token');
export const setRefreshToken = (t: string) => localStorage.setItem('refresh_token', t);

// clear
export const clearTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

export const getToken = getAccessToken;

export function parseJwt<T = any>(token: string): T | null {
  try {
    const [, payload] = token.split('.');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

export function isExpired(token: string): boolean {
  const data = parseJwt<{ exp?: number }>(token);
  if (!data?.exp) return false; // se non è JWT, non forziamo
  const nowSec = Math.floor(Date.now() / 1000);
  return data.exp <= nowSec;
}
