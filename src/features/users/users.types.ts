





import { UserRole } from '@/features/auth/auth.types';
import { PaginationMeta } from '@/lib/query-helper';

export interface UserDocument {
  _id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: UserRole;

  avatar?: string | null;

  avatarUrl?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UsersState {
  users: UserDocument[];
  pagination: PaginationMeta;
  isLoading: boolean;
  error: string | null;
}