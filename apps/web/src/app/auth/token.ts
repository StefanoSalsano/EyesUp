// access
export const getAccessToken = () => localStorage.getItem('eyesUP_access_token');
export const setAccessToken = (t: string) => localStorage.setItem('eyesUP_access_token', t);

// refresh
export const getRefreshToken = () => localStorage.getItem('eyesUP_refresh_token');
export const setRefreshToken = (t: string) => localStorage.setItem('eyesUP_refresh_token', t);

// clear
export const clearTokens = () => {
  localStorage.removeItem('eyesUP_access_token');
  localStorage.removeItem('eyesUP_refresh_token');
};

export const getToken = getAccessToken;

export function parseJwt<T = never>(token: string): T | null {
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
