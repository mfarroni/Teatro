import { apiRequest } from './apiClient';
import type { AuthResponse, User } from '../types';

export const authService = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  googleMockLogin: (payload: {
    email: string;
    firstName: string;
    lastName: string;
  }) =>
    apiRequest<AuthResponse>('/auth/oauth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => apiRequest<{ user: User }>('/auth/me'),
};
