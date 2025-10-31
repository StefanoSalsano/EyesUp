export function getToken(): string | null {
  return localStorage.getItem('access_token');
}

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
