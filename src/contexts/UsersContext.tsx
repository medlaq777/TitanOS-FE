"use client";

import { ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { createStrictContext, getErrorMessage, RequestResult } from "@/contexts/context-utils";
import { usersService } from "@/features/users/users.service";
import { UserDocument, UsersState } from "@/features/users/users.types";
import { ListQueryParams, PaginationMeta } from "@/lib/query-helper";
import { invalidateUserLabelMapCache } from "@/lib/dashboard-labels";

interface UsersContextValue {
  usersState: UsersState;
  fetchUsers: (query?: ListQueryParams) => Promise<RequestResult>;
  getUserById: (id: string) => Promise<RequestResult>;
  createUser: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: "ADMIN" | "USER";
  }) => Promise<RequestResult>;
  updateUser: (
  id: string,
  data: Partial<Pick<UserDocument, "firstName" | "lastName" | "email" | "role" | "isActive">>)
  => Promise<RequestResult>;
  updateUserPassword: (id: string, newPassword: string) => Promise<RequestResult>;
  deleteUser: (id: string) => Promise<RequestResult>;
}

const [UsersContext, useUsers] = createStrictContext<UsersContextValue>("useUsers", "UsersProvider");

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0
};

const DEFAULT_QUERY: ListQueryParams = {
  page: 1,
  limit: 10
};

export function UsersProvider({ children }: {children: ReactNode;}) {
  const lastQueryRef = useRef<ListQueryParams>(DEFAULT_QUERY);
  const [usersState, setUsersState] = useState<UsersState>({
    users: [],
    pagination: DEFAULT_PAGINATION,
    isLoading: false,
    error: null
  });

  const fetchUsers = useCallback(async (query?: ListQueryParams): Promise<RequestResult> => {
    const activeQuery = { ...lastQueryRef.current, ...query };
    lastQueryRef.current = activeQuery;
    setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const result = await usersService.getUsers(activeQuery);
      setUsersState({ users: result.items, pagination: result.pagination, isLoading: false, error: null });
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Users list endpoint is currently unavailable.");
      setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const getUserById = useCallback(async (id: string): Promise<RequestResult> => {
    setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const user = await usersService.getUserById(id);
      setUsersState((prev) => {
        const exists = prev.users.some((item) => item._id === user._id);
        return {
          users: exists ? prev.users.map((item) => item._id === user._id ? user : item) : [user, ...prev.users],
          pagination: prev.pagination,
          isLoading: false,
          error: null
        };
      });
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to fetch user");
      setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const createUser = useCallback(
    async (data: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      role: "ADMIN" | "USER";
    }): Promise<RequestResult> => {
      setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        await usersService.createUser(data);
        invalidateUserLabelMapCache();
        await fetchUsers(lastQueryRef.current);
        return { success: true };
      } catch (error) {
        const message = getErrorMessage(error, "Failed to create user");
        setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
        return { success: false, error: message };
      }
    },
    [fetchUsers]
  );

  const updateUser = useCallback(
    async (
    id: string,
    data: Partial<Pick<UserDocument, "firstName" | "lastName" | "email" | "role" | "isActive">>)
    : Promise<RequestResult> => {
      setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        await usersService.updateUser(id, data);
        invalidateUserLabelMapCache();
        await fetchUsers(lastQueryRef.current);
        return { success: true };
      } catch (error) {
        const message = getErrorMessage(error, "Failed to update user");
        setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
        return { success: false, error: message };
      }
    },
    [fetchUsers]
  );

  const updateUserPassword = useCallback(
    async (id: string, newPassword: string): Promise<RequestResult> => {
      setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        await usersService.updatePassword(id, newPassword);
        await fetchUsers(lastQueryRef.current);
        return { success: true };
      } catch (error) {
        const message = getErrorMessage(error, "Failed to update user password");
        setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
        return { success: false, error: message };
      }
    },
    [fetchUsers]
  );

  const deleteUser = useCallback(async (id: string): Promise<RequestResult> => {
    setUsersState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await usersService.deleteUser(id);
      invalidateUserLabelMapCache();
      await fetchUsers(lastQueryRef.current);
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Failed to delete user");
      setUsersState((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, [fetchUsers]);

  const value = useMemo<UsersContextValue>(
    () => ({ usersState, fetchUsers, getUserById, createUser, updateUser, updateUserPassword, deleteUser }),
    [usersState, fetchUsers, getUserById, createUser, updateUser, updateUserPassword, deleteUser]
  );

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>;
}

export { useUsers };
