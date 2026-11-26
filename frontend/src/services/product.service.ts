import { apiRequest } from './api';

import type { ProductPage } from '../types/product';

export function listProducts(
  accessToken: string,
  limit: number,
  cursor: string | null = null,
  signal?: AbortSignal,
): Promise<ProductPage> {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  if (cursor) {
    params.set('cursor', cursor);
  }

  return apiRequest<ProductPage>(
    `/products?${params.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal,
    },
  );
}
