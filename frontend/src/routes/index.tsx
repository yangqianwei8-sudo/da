import { lazy } from 'react';
import { Navigate, Outlet, useRoutes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/auth/ProtectedRoute';

const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const ArchiveListPage = lazy(() => import('../pages/archives/ArchiveListPage'));
const ArchiveShelvingPage = lazy(() => import('../pages/archives/ArchiveShelvingPage'));
const ArchiveDetailPage = lazy(() => import('../pages/archives/ArchiveDetailPage'));
const ProjectListPage = lazy(() => import('../pages/projects/ProjectListPage'));
const CategoryManagementPage = lazy(() => import('../pages/categories/CategoryManagementPage'));
const StorageManagementPage = lazy(() => import('../pages/storage/StorageManagementPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const BorrowListPage = lazy(() => import('../pages/borrows/BorrowListPage'));
const AuditLogPage = lazy(() => import('../pages/audit/AuditLogPage'));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage'));

const ProtectedLayout = () => (
  <ProtectedRoute>
    <MainLayout>
      <Outlet />
    </MainLayout>
  </ProtectedRoute>
);

const AppRouter = () =>
  useRoutes([
    {
      path: '/login',
      element: <LoginPage />,
    },
    {
      path: '/',
      element: <ProtectedLayout />,
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: 'dashboard', element: <DashboardPage /> },
        { path: 'archives', element: <ArchiveListPage /> },
        {
          path: 'archives/shelving',
          element: (
            <ProtectedRoute roles={['ADMIN', 'ARCHIVE_MANAGER']}>
              <ArchiveShelvingPage />
            </ProtectedRoute>
          ),
        },
        { path: 'archives/:id', element: <ArchiveDetailPage /> },
        { path: 'projects', element: <ProjectListPage /> },
        {
          path: 'borrows',
          element: (
            <ProtectedRoute roles={['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER', 'EMPLOYEE']}>
              <BorrowListPage />
            </ProtectedRoute>
          ),
        },
        {
          path: 'categories',
          element: (
            <ProtectedRoute roles={['ADMIN', 'ARCHIVE_MANAGER']}>
              <CategoryManagementPage />
            </ProtectedRoute>
          ),
        },
        {
          path: 'storage',
          element: (
            <ProtectedRoute roles={['ADMIN', 'ARCHIVE_MANAGER']}>
              <StorageManagementPage />
            </ProtectedRoute>
          ),
        },
        {
          path: 'audit-logs',
          element: (
            <ProtectedRoute roles={['ADMIN', 'ARCHIVE_MANAGER']}>
              <AuditLogPage />
            </ProtectedRoute>
          ),
        },
        {
          path: 'settings',
          element: (
            <ProtectedRoute roles={['ADMIN']}>
              <SettingsPage />
            </ProtectedRoute>
          ),
        },
      ],
    },
    {
      path: '*',
      element: (
        <ProtectedRoute>
          <MainLayout>
            <NotFoundPage />
          </MainLayout>
        </ProtectedRoute>
      ),
    },
  ]);

export default AppRouter;

