const API_URL = import.meta.env.VITE_API_URL as string;

export function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(apiUrl('/auth/refresh'), {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!res.ok) return false;
        const json = await res.json().catch(() => null);
        const newToken = json?.data?.accessToken ?? json?.accessToken;
        if (newToken) localStorage.setItem('accessToken', newToken);
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => {
          refreshPromise = null;
        }, 0);
      }
    })();
  }
  return refreshPromise;
}

type FetchOptions = RequestInit & { _retried?: boolean };

export async function apiFetch<T>(
  path: string,
  init?: FetchOptions,
): Promise<T> {
  const token = localStorage.getItem('accessToken');
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (
    res.status === 401 &&
    !init?._retried &&
    path !== '/auth/refresh' &&
    path !== '/auth/login'
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiFetch<T>(path, { ...init, _retried: true });
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Error ${res.status}`);
  }

  const json = await res.json();
  return json.data ?? json;
}
