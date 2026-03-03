import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken,
  clearTokens,
  isExpired,
} from '../../auth/token';

function resolveApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

  // Se non è definita, in preview/prod dove FE e BE stanno insieme:
  if (!envUrl) return '/api';

  // Se è la tua env locale (localhost) ma non sei in localhost, fallback a /api
  // (copre proprio il tuo caso: build fatta con env locale ma runtime su dominio)
  try {
    const u = new URL(envUrl, window.location.origin);
    const isEnvLocalhost = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    const isRuntimeLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    if (isEnvLocalhost && !isRuntimeLocalhost) return '/api';
  } catch {
    // se envUrl è relativo tipo "/api" va benissimo
  }

  return envUrl;
}

const API_BASE_URL = resolveApiBaseUrl();

export const getStorageUrl = (path: string) => {
  const base = API_BASE_URL.replace(/\/api$/, '');
  return `${base}/storage/${path}`;
};

export const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false,
});

// --- Request: Bearer se access valido ---
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isExpired(token)) {
    config.headers = config.headers ?? {};
    config.headers.set('Authorization', `Bearer ${token}`);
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

    if (status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      if (!window.location.pathname.startsWith('/signin')) {
        const from = window.location.pathname + window.location.search;
        window.location.assign(`/signin?from=${encodeURIComponent(from)}`);
      }
      return Promise.reject(error);
    }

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

    isRefreshing = true;
    try {
      // ✅ usa la stessa baseURL dell'istanza http
      const { data } = await http.post(`/auth/refresh`, {
        refreshToken: refresh,
      });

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
