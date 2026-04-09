import api, { unwrapApiData } from '@/services/api';
import { coerceArray } from '@/lib/coerce-api';
import { Article } from './articles.types';

export const articlesService = {
  getArticles: async (): Promise<Article[]> => {
    const response = await api.get('/articles');
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<Article>(raw);
  },

  getArticleById: async (id: string): Promise<Article> => {
    const response = await api.get(`/articles/${id}`);
    return response.data.data;
  },

  createArticle: async (data: Partial<Article>): Promise<Article> => {
    const response = await api.post('/articles', data);
    return response.data.data;
  },

  updateArticle: async (id: string, data: Partial<Article>): Promise<Article> => {
    const response = await api.put(`/articles/${id}`, data);
    return response.data.data;
  },

  deleteArticle: async (id: string): Promise<void> => {
    await api.delete(`/articles/${id}`);
  },

  publishArticle: async (id: string): Promise<unknown> => {
    const response = await api.post(`/articles/${id}/publish`);
    return response.data?.data || response.data;
  },

  incrementReads: async (id: string): Promise<unknown> => {
    const response = await api.post(`/articles/${id}/increment-reads`);
    return response.data?.data || response.data;
  }
};