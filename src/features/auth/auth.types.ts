

export type UserRole = 'ADMIN' | 'USER';



export type ClubRole = 'STAFF' | 'COACH' | 'MEDICAL' | 'PLAYER' | 'FAN' | 'MANAGER' | 'MEDIA';





export type EffectiveRole = 'ADMIN' | 'USER';


export function normalizeClubRole(role: string | null | undefined): ClubRole | null {
  if (!role) return null;
  if (role === 'STAFF' || role === 'MANAGER') return 'COACH';
  if (role === 'COACH' || role === 'MEDICAL' || role === 'PLAYER' || role === 'FAN' || role === 'MEDIA') {
    return role;
  }
  return null;
}


export function normalizeEffectiveRole(role: string | null | undefined): ClubRole | null {
  return normalizeClubRole(role);
}

export function getEffectiveRole(user: User): EffectiveRole {
  if (user.role === 'ADMIN') return 'ADMIN';
  return 'USER';
}



export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;

  clubRole?: ClubRole;
  isActive?: boolean;
  /** Profile image path/URL from API (e.g. storage key or absolute URL). */
  avatar?: string;
  avatarUrl?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
}

export interface LoginData {
  email: string;
  password: string;
}