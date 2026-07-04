export type RoleName = 'ADMIN' | 'ARCHIVE_MANAGER' | 'PROJECT_MANAGER' | 'EMPLOYEE';

export type User = {
  id: string;
  username: string;
  fullName: string;
  email?: string | null;
  orgUnitId?: string | null;
  roles: RoleName[];
};

