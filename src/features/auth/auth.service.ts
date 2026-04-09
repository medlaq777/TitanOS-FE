import api from '../../services/api';
import { AuthResponse, LoginData, RegisterData, User } from './auth.types';

function shouldRetryRegister(error: unknown): boolean {
  const err = error as {code?: string;message?: string;response?: unknown;};
  if (err.response) return false;
  if (err.code === 'ERR_NETWORK' || err.code === 'ECONNRESET') return true;
  return typeof err.message === 'string' && err.message.includes('ERR_CONNECTION_RESET');
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const authService = {
  login: async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', data);
    return response.data.data;
  },

  register: async (data: RegisterData): Promise<User> => {
    try {
      const response = await api.post('/auth/register', data);
      return response.data.data;
    } catch (error) {
      if (!shouldRetryRegister(error)) {
        throw error;
      }

      await delay(300);
      const retryResponse = await api.post('/auth/register', data);
      return retryResponse.data.data;
    }
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  refresh: async (): Promise<{accessToken: string;refreshToken: string;}> => {
    const response = await api.post('/auth/refresh');
    return response.data.data;
  }
};
