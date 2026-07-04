import { Spin, Typography } from 'antd';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import type { RoleName } from '../../types/role';

type ProtectedRouteProps = {
  children: React.ReactElement;
  roles?: RoleName[];
};

const ProtectedRoute = ({ children, roles }: ProtectedRouteProps) => {
  const { isAuthenticated, user, isReady } = useAuthStore();

  if (!isReady) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4rem' }}>
        <Spin size="large" />
        <Typography.Text type="secondary" style={{ marginTop: 16 }}>
          授权验证中...
        </Typography.Text>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0) {
    const hasRole = user?.roles.some((role) => roles.includes(role));
    if (!hasRole) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;

