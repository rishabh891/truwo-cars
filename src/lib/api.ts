/**
 * API client for Truwo backends. Mirrors the web app's `/lib/api.ts`
 * contract, but routes paths to the buyer vs seller backend the way the
 * Next.js rewrites did in next.config.ts.
 *
 * Routing rules (path is always given as "/api/..."):
 *   /api/sell/*           → seller backend
 *   /api/voice/*          → seller backend (voice deferred in MVP)
 *   /api/auth/* | rest    → buyer backend
 *
 * Auth is injected from AsyncStorage: `Authorization: Bearer <token>` +
 * `X-Phone: <phone>`. Tokens are loaded lazily on every request so the
 * client always reflects the current session without needing to be
 * re-instantiated on login/logout.
 */
import { env } from './env';
import { storage, StorageKeys } from './storage';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOpts {
  headers?: Record<string, string>;
  /** Skip JSON parse — return the raw Response. Useful for binary/HEAD. */
  raw?: boolean;
  /** Abort signal for cancellation. */
  signal?: AbortSignal;
}

export class ApiError extends Error {
  status: number;
  body: string;
  constructor(message: string, status: number, body: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

function resolveBase(path: string): string {
  // LiveKit token lives on a dedicated voice-token server (port 8002 in dev)
  // — mirrors the web app's next.config.ts rewrite for /api/voice/token.
  if (path.startsWith('/api/voice/token')) {
    return env.voiceApiUrl;
  }
  if (path.startsWith('/api/sell') || path.startsWith('/api/voice')) {
    return env.sellerApiUrl;
  }
  return env.buyerApiUrl;
}

async function injectAuthHeaders(base: Record<string, string>): Promise<Record<string, string>> {
  const [token, phone] = await Promise.all([
    storage.getItem(StorageKeys.authToken),
    storage.getItem(StorageKeys.userPhone),
  ]);
  const headers: Record<string, string> = { ...base };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (phone) headers['X-Phone'] = phone;
  return headers;
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  opts: RequestOpts = {},
): Promise<T> {
  const base = resolveBase(path);
  const url = `${base}${path}`;

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const baseHeaders: Record<string, string> = { Accept: 'application/json' };
  if (!isFormData && body !== undefined) {
    baseHeaders['Content-Type'] = 'application/json';
  }

  const headers = await injectAuthHeaders({ ...baseHeaders, ...(opts.headers ?? {}) });

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'network error';
    throw new ApiError(`${method} ${path} → network: ${msg}`, 0, '');
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(`${method} ${path} → ${res.status}: ${text}`, res.status, text);
  }

  if (opts.raw) return res as unknown as T;

  // Tolerate empty bodies (204, etc.)
  const text = await res.text();
  if (!text) return undefined as unknown as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export const api = {
  get: <T>(path: string, opts?: RequestOpts) => request<T>('GET', path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOpts) =>
    request<T>('POST', path, body, opts),
  put: <T>(path: string, body?: unknown, opts?: RequestOpts) =>
    request<T>('PUT', path, body, opts),
  delete: <T>(path: string, opts?: RequestOpts) =>
    request<T>('DELETE', path, undefined, opts),
  upload: <T>(path: string, formData: FormData, opts?: RequestOpts) =>
    request<T>('POST', path, formData, opts),
};
