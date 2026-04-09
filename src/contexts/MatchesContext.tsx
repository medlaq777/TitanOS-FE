"use client";

import { ReactNode, useCallback, useMemo, useState } from "react";
import { matchesService } from "@/features/matches/matches.service";
import { Match, MatchesState } from "@/features/matches/matches.types";
import { createStrictContext, getErrorMessage, RequestResult } from "@/contexts/context-utils";

interface MatchesContextValue {
  matchesState: MatchesState;
  fetchMatches: () => Promise<RequestResult>;
  createMatch: (data: Partial<Match>) => Promise<RequestResult>;
  updateMatch: (id: string, data: Partial<Match>) => Promise<RequestResult>;
  deleteMatch: (id: string) => Promise<RequestResult>;
}

const [MatchesContext, useMatches] = createStrictContext<MatchesContextValue>("useMatches", "MatchesProvider");

export function MatchesProvider({ children }: {children: ReactNode;}) {
  const [matchesState, setMatchesState] = useState<MatchesState>({
    matches: [],
    isLoading: false,
    error: null
  });

  const fetchMatches = useCallback(async (): Promise<RequestResult> => {
    setMatchesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await matchesService.getMatches();
      setMatchesState({ matches: data, isLoading: false, error: null });
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to fetch matches");
      setMatchesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const createMatch = useCallback(async (data: Partial<Match>): Promise<RequestResult> => {
    setMatchesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const created = await matchesService.createMatch(data);
      setMatchesState((prev) => ({
        matches: [created, ...prev.matches],
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const ax = error as {response?: {status?: number;data?: unknown;};};
      if (typeof console !== "undefined" && console.error) {
        console.error(
          "[createMatch]",
          ax.response?.status,
          ax.response?.data && Object.keys(ax.response.data as object).length > 0 ?
          ax.response.data :
          getErrorMessage(error, "Failed to create match")
        );
      }
      const message = getErrorMessage(error, "Failed to create match");
      setMatchesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const updateMatch = useCallback(async (id: string, data: Partial<Match>): Promise<RequestResult> => {
    setMatchesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const updated = await matchesService.updateMatch(id, data);
      setMatchesState((prev) => ({
        matches: prev.matches.map((item) => item._id === id ? updated : item),
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to update match");
      setMatchesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const deleteMatch = useCallback(async (id: string): Promise<RequestResult> => {
    setMatchesState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await matchesService.deleteMatch(id);
      setMatchesState((prev) => ({
        matches: prev.matches.filter((item) => item._id !== id),
        isLoading: false,
        error: null
      }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to delete match");
      setMatchesState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const value = useMemo<MatchesContextValue>(
    () => ({ matchesState, fetchMatches, createMatch, updateMatch, deleteMatch }),
    [matchesState, fetchMatches, createMatch, updateMatch, deleteMatch]
  );

  return <MatchesContext.Provider value={value}>{children}</MatchesContext.Provider>;
}

export { useMatches };
