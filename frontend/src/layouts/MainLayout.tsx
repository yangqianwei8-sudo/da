import {
  ApartmentOutlined,
  AuditOutlined,
  DashboardOutlined,
  DownOutlined,
  DatabaseOutlined,
  FileSyncOutlined,
  FolderOpenOutlined,
  InboxOutlined,
  LogoutOutlined,
  ProjectOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Dropdown, Layout, Menu, Space, Tag, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const { Sider, Header, Content } = Layout;

type MenuConfig = {
  key: string;
  icon: React.ReactNode;
  label: React.ReactNode;
  roles?: string[];
  disabled?: boolean;
};

const menuConfig: MenuConfig[] = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: <Link to="/dashboard">数据看板</Link>,
  },
  {
    key: '/archives',
    icon: <FolderOpenOutlined />,
    label: <Link to="/archives">档案目录</Link>,
  },
  {
    key: '/archives/shelving',
    icon: <InboxOutlined />,
    label: <Link to="/archives/shelving">档案上架</Link>,
    roles: ['ADMIN', 'ARCHIVE_MANAGER'],
  },
  {
    key: '/projects',
    icon: <ProjectOutlined />,
    label: <Link to="/projects">项目管理</Link>,
    roles: ['ADMIN', 'PROJECT_MANAGER'],
  },
  {
    key: '/borrows',
    icon: <FileSyncOutlined />,
    label: <Link to="/borrows">借阅管理</Link>,
    roles: ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER', 'EMPLOYEE'],
  },
  {
    key: '/categories',
    icon: <ApartmentOutlined />,
    label: <Link to="/categories">分类管理</Link>,
    roles: ['ADMIN', 'ARCHIVE_MANAGER'],
  },
  {
    key: '/storage',
    icon: <DatabaseOutlined />,
    label: <Link to="/storage">库房配置</Link>,
    roles: ['ADMIN', 'ARCHIVE_MANAGER'],
  },
  {
    key: '/audit-logs',
    icon: <AuditOutlined />,
    label: <Link to="/audit-logs">审计日志</Link>,
    roles: ['ADMIN', 'ARCHIVE_MANAGER'],
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: <Link to="/settings">系统设置</Link>,
    roles: ['ADMIN'],
  },
];

const roleLabelMap: Record<string, string> = {
  ADMIN: '系统管理员',
  ARCHIVE_MANAGER: '档案管理员',
  PROJECT_MANAGER: '项目负责人',
  EMPLOYEE: '员工',
};

const rolePriority: string[] = ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER', 'EMPLOYEE'];

type MainLayoutProps = {
  children: React.ReactNode;
};

const MainLayout = ({ children }: MainLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const filteredMenuItems = useMemo(() => {
    const roles = user?.roles ?? [];
    return menuConfig
      .filter((item) => {
        if (!item.roles || item.roles.length === 0) {
          return true;
        }
        return roles.some((role) => item.roles?.includes(role));
      })
      .map<MenuProps['items'][number]>((item) => ({
        key: item.key,
        icon: item.icon,
        label: item.label,
        disabled: item.disabled,
      }));
  }, [user]);

  const selectedKeys = useMemo(() => {
    const matching = filteredMenuItems
      .filter((item) => location.pathname.startsWith(String(item?.key)))
      .sort((a, b) => String(b?.key).length - String(a?.key).length)[0];
    return matching ? [String(matching.key)] : ['/dashboard'];
  }, [filteredMenuItems, location.pathname]);

  const primaryRole = useMemo(() => {
    const roles = user?.roles ?? [];
    return rolePriority.find((role) => roles.includes(role));
  }, [user]);

  const primaryRoleLabel = primaryRole ? roleLabelMap[primaryRole] : '未分配角色';
  const remainingRoles = useMemo(() => {
    const roles = user?.roles ?? [];
    return roles.filter((role) => role !== primaryRole);
  }, [user, primaryRole]);

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
    },
  ];

  const handleUserMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      logout();
      navigate('/login', { replace: true });
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth={64}>
        <div style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
            维海档案
          </Typography.Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          items={filteredMenuItems}
          style={{ marginTop: 8 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography.Title level={4} style={{ margin: 0 }}>
            档案管理中心
          </Typography.Title>
          <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenuClick }} trigger={['click']}>
            <Space
              align="center"
              size={12}
              style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: 999, border: '1px solid #e5e7eb' }}
            >
              <Avatar icon={<UserOutlined />} />
              <div style={{ textAlign: 'left' }}>
                <Typography.Text strong style={{ display: 'block' }}>
                  {user?.fullName ?? user?.username ?? '用户'}
                </Typography.Text>
                <Space size={4} wrap>
                  <Tag color="blue">{primaryRoleLabel}</Tag>
                  {remainingRoles.map((role) => (
                    <Tag key={role} color="default">
                      {roleLabelMap[role] ?? role}
                    </Tag>
                  ))}
                </Space>
              </div>
              <DownOutlined style={{ fontSize: 12, color: '#666' }} />
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ padding: '24px', background: '#f7f9fc' }}>{children}</Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;

