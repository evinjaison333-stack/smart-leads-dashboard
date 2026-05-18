import axios from 'axios';

/** In dev, force same-origin `/api` when env still points at a local :5000 URL so Vite’s proxy is used. */
function resolveApiBaseURL(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (import.meta.env.DEV) {
    if (
      !raw ||
      raw === 'http://localhost:5000/api' ||
      raw === 'http://127.0.0.1:5000/api'
    ) {
      return '/api';
    }
    return raw;
  }
  return raw || '/api';
}

const api = axios.create({
  baseURL: resolveApiBaseURL(),
});

let __agentLoggedBase = false;

api.interceptors.request.use((config) => {
  // #region agent log
  if (!__agentLoggedBase) {
    __agentLoggedBase = true;
    fetch('http://127.0.0.1:7336/ingest/4b7241ce-be0c-4693-8e6b-30134758f078', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': 'f5bf7f',
      },
      body: JSON.stringify({
        sessionId: 'f5bf7f',
        hypothesisId: 'H1',
        location: 'axiosInstance.ts:request',
        message: 'client_api_base_resolved',
        data: {
          resolvedBaseURL: String(config.baseURL ?? ''),
          envRaw: String(import.meta.env.VITE_API_BASE_URL ?? ''),
          dev: import.meta.env.DEV,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }
  // #endregion
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // #region agent log
    if (axios.isAxiosError(err)) {
      fetch('http://127.0.0.1:7336/ingest/4b7241ce-be0c-4693-8e6b-30134758f078', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Debug-Session-Id': 'f5bf7f',
        },
        body: JSON.stringify({
          sessionId: 'f5bf7f',
          hypothesisId: err.response ? 'H6' : 'H1',
          location: 'axiosInstance.ts:response_error',
          message: 'axios_error',
          data: {
            code: err.code ?? null,
            errMessage: err.message,
            baseURL: err.config?.baseURL ?? null,
            path: err.config?.url ?? null,
            status: err.response?.status ?? null,
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
    }
    // #endregion
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
