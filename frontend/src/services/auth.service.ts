import { apiRequest } from './api';

import type {
  LoginRequest,
  LoginResponse,
} from '../types/auth';

export function login(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}