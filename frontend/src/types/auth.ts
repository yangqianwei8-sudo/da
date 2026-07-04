import type { RoleName } from './role';

export type AuthUser = {
  id: string;
  username: string;
  fullName: string;
  email?: string | null;
  orgUnitId?: string | null;
  roles: RoleName[];
};

export type LoginRequest = {
  username: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
  user: AuthUser;
};

