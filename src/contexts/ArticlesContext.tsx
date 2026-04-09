"use client";

import { ReactNode, useCallback, useMemo, useState } from "react";
import { articlesService } from "@/features/articles/articles.service";
import { Article } from "@/features/articles/articles.types";
import { createStrictContext, getErrorMessage, RequestResult } from "@/contexts/context-utils";

interface ArticlesState {
  articles: Article[];
  isLoading: boolean;
  error: string | null;
}

interface ArticlesContextValue {
  articlesState: ArticlesState;
  fetchArticles: () => Promise<RequestResult>;
  createArticle: (data: Partial<Article>) => Promise<RequestResult>;
  updateArticle: (id: string, data: Partial<Article>) => Promise<RequestResult>;
  deleteArticle: (id: string) => Promise<RequestResult>;
}

const [ArticlesContext, useArticles] = createStrictContext<ArticlesContextValue>("useArticles", "ArticlesProvider");

export function ArticlesProvider({ children }: {children: ReactNode;}) {
  const [articlesState, setArticlesState] = useState<ArticlesState>({
    articles: [],
    isLoading: false,
    error: null
  });

  const fetchArticles = useCallback(async (): Promise<RequestResult> => {
    setArticlesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await articlesService.getArticles();
      setArticlesState({ articles: data, isLoading: false, error: null });
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to fetch articles");
      setArticlesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const createArticle = useCallback(async (data: Partial<Article>): Promise<RequestResult> => {
    setArticlesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const created = await articlesService.createArticle(data);
      setArticlesState((prev) => ({
        articles: [created, ...prev.articles],
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to create article");
      setArticlesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const updateArticle = useCallback(async (id: string, data: Partial<Article>): Promise<RequestResult> => {
    setArticlesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const updated = await articlesService.updateArticle(id, data);
      setArticlesState((prev) => ({
        articles: prev.articles.map((item) => item._id === id ? updated : item),
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to update article");
      setArticlesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const deleteArticle = useCallback(async (id: string): Promise<RequestResult> => {
    setArticlesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await articlesService.deleteArticle(id);
      setArticlesState((prev) => ({
        articles: prev.articles.filter((item) => item._id !== id),
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to delete article");
      setArticlesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const value = useMemo<ArticlesContextValue>(
    () => ({ articlesState, fetchArticles, createArticle, updateArticle, deleteArticle }),
    [articlesState, fetchArticles, createArticle, updateArticle, deleteArticle]
  );

  return <ArticlesContext.Provider value={value}>{children}</ArticlesContext.Provider>;
}

export { useArticles };
