import { API_BASE_URL } from '../config';
import { useSession } from '../stores/session';

/** An error with a message that is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Send without the saved token (login, register, guest). */
  anonymous?: boolean;
  timeoutMs?: number;
}

/** Turns NestJS error bodies ({ message: string | string[] }) into one sentence. */
function messageFrom(body: unknown, status: number): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message) && message.length) return String(message[0]);
  if (typeof message === 'string' && message) return message;
  if (status >= 500) return 'Something went wrong on our side. Please try again.';
  return 'That didn\'t work. Please try again.';
}

/** Calls the API and returns the parsed JSON. Throws ApiError with a friendly message. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, anonymous = false, timeoutMs = 20_000 } = options;
  // A screen can mount before the saved token has been read (e.g. a web reload).
  if (!anonymous && !useSession.getState().ready) await useSession.getState().load();
  const token = anonymous ? null : useSession.getState().token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      controller.signal.aborted
        ? 'The server is taking too long. Check your connection and try again.'
        : "Can't reach ScAN. Check your internet connection and try again.",
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    // Saved session no longer valid (expired or account deleted): start over.
    if (response.status === 401 && token) void useSession.getState().signOut();
    throw new ApiError(messageFrom(data, response.status), response.status);
  }
  return data as T;
}

/** A user-facing message for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Something went wrong. Please try again.';
}
