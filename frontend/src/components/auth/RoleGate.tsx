import type { ReactNode } from 'react';
import { useAuthStore } from '../../store/authStore';
import type { RoleName } from '../../types/role';

type RoleGateProps = {
  allow?: RoleName[];
  deny?: RoleName[];
  fallback?: ReactNode;
  children: ReactNode;
};

const RoleGate = ({ allow, deny, fallback = null, children }: RoleGateProps) => {
  const { user } = useAuthStore();
  const roles = user?.roles ?? [];

  if (deny && deny.some((role) => roles.includes(role))) {
    return <>{fallback}</>;
  }

  if (allow && allow.length > 0) {
    const hasAllowedRole = roles.some((role) => allow.includes(role));
    if (!hasAllowedRole) {
      return <>{fallback}</>;
    }
  }

  return <>{children}</>;
};

export default RoleGate;
