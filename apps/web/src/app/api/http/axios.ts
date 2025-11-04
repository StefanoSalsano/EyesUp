import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken, // opzionale: se /refresh ritorna anche il refresh
  clearTokens,
  isExpired,
} from '../../auth/token';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: false,
});

// --- Request: Bearer se access valido ---
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isExpired(token)) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response: 401 → refresh single-flight + retry ---
let isRefreshing = false;
let queue: Array<(t: string | null) => void> = [];

function enqueue(cb: (t: string | null) => void) {
  queue.push(cb);
}
function flush(token: string | null) {
  queue.forEach((cb) => cb(token));
  queue = [];
}

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    // fuori dal caso 401 o già ritentata → passa l'errore
    if (status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    // se manca refresh → logout hard
    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      if (!window.location.pathname.startsWith('/signin')) {
        const from = window.location.pathname + window.location.search;
        window.location.assign(`/signin?from=${encodeURIComponent(from)}`);
      }
      return Promise.reject(error);
    }

    // metti in coda chi attende il nuovo access
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        enqueue((newAccess) => {
          if (!newAccess) return reject(error);
          original._retry = true;
          (original.headers = original.headers ?? {}).Authorization = `Bearer ${newAccess}`;
          resolve(http.request(original));
        });
      });
    }

    // esegui un solo refresh per volta
    isRefreshing = true;
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
        refreshToken: refresh,
      });
      // atteso: { accessToken, refreshToken? }
      const newAccess: string = data.accessToken;
      const newRefresh: string | undefined = data.refreshToken;

      setAccessToken(newAccess);
      if (newRefresh) setRefreshToken(newRefresh);

      flush(newAccess);

      original._retry = true;
      (original.headers = original.headers ?? {}).Authorization = `Bearer ${newAccess}`;
      return http.request(original);
    } catch (e) {
      clearTokens();
      flush(null);
      if (!window.location.pathname.startsWith('/signin')) {
        const from = window.location.pathname + window.location.search;
        window.location.assign(`/signin?from=${encodeURIComponent(from)}`);
      }
      return Promise.reject(e);
    } finally {
      isRefreshing = false;
    }
  },
);
