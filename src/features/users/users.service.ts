import api, { unwrapApiData } from '@/services/api';
import { UserDocument } from './users.types';
import { buildQueryString, ListQueryParams, normalizePaginatedResult, PaginatedResult } from '@/lib/query-helper';

export const usersService = {
  getUsers: async (query?: ListQueryParams): Promise<PaginatedResult<UserDocument>> => {
    try {
      const response = await api.get(`/users${buildQueryString(query)}`);
      const payload = unwrapApiData<unknown>(response);
      return normalizePaginatedResult<UserDocument>(payload, query?.page ?? 1, query?.limit ?? 10);
    } catch {
      return {
        items: [],
        pagination: {
          page: query?.page ?? 1,
          limit: query?.limit ?? 10,
          total: 0,
          totalPages: 0
        }
      };
    }
  },

  getCurrentUser: async (): Promise<UserDocument> => {
    const response = await api.get('/users/me');
    return unwrapApiData<UserDocument>(response);
  },

  createUser: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: 'ADMIN' | 'USER';
  }): Promise<UserDocument> => {


    const response = await api.post('/users', {
      userType: data.role,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: data.email.trim(),
      passwordHash: data.password,
      phone: '',
      status: 'ACTIVE',
      joinDate: new Date().toISOString(),
      role: data.role
    });
    return unwrapApiData<UserDocument>(response);
  },

  getUserById: async (id: string): Promise<UserDocument> => {
    const response = await api.get(`/users/${id}`);
    return unwrapApiData<UserDocument>(response);
  },

  updateUser: async (
  id: string,
  data: Partial<Pick<UserDocument, 'firstName' | 'lastName' | 'email' | 'role' | 'isActive'>>)
  : Promise<UserDocument> => {
    const response = await api.put(`/users/${id}`, data);
    return unwrapApiData<UserDocument>(response);
  },

  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  updatePassword: async (id: string, newPassword: string): Promise<unknown> => {
    const response = await api.post(`/users/${id}/update-password`, { newPassword });
    return unwrapApiData<unknown>(response);
  },

  updateProfileUser: async (id: string, data: Record<string, unknown>): Promise<unknown> => {
    const response = await api.post(`/users/${id}/update-profile`, { data });
    return unwrapApiData<unknown>(response);
  }
};