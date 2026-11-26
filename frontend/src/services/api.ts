export class ApiError extends Error {
  public readonly status: number;
  public readonly retryAfter: string | null;

  constructor(
    status: number,
    message: string,
    retryAfter: string | null = null,
  ) {
    super(message);

    this.name = 'ApiError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    const message =
      typeof body?.message === 'string'
        ? body.message
        : 'Unable to complete the request.';

    throw new ApiError(
      response.status,
      message,
      response.headers.get('Retry-After'),
    );
  }

  return response.json() as Promise<T>;
}