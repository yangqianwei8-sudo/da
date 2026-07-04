import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LoginPage from '../LoginPage';

const mockNavigate = vi.fn();
const mockSetCredentials = vi.fn();
const mockLogin = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/services/authService', () => ({
  __esModule: true,
  login: (...args: unknown[]) => mockLogin(...args),
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: (selector: (state: { setCredentials: typeof mockSetCredentials }) => unknown) =>
    selector({ setCredentials: mockSetCredentials }),
}));

describe('LoginPage', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    mockNavigate.mockReset();
    mockSetCredentials.mockReset();
    mockLogin.mockReset();
  });

  it('submits credentials and navigates on success', async () => {
    const payload = {
      accessToken: 'jwt',
      user: { id: 'user-1', username: 'admin', fullName: '系统管理员', roles: ['ADMIN'] },
    };
    mockLogin.mockResolvedValue(payload);

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('用户名'), 'admin');
    await user.type(screen.getByPlaceholderText('密码'), 'Secret123!');

    await user.click(screen.getByRole('button', { name: '登 录' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        username: 'admin',
        password: 'Secret123!',
      });
    });

    expect(mockSetCredentials).toHaveBeenCalledWith(payload);
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
  });

  it('shows error when login fails', async () => {
    mockLogin.mockRejectedValue(new Error('凭据不正确'));

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('用户名'), 'admin');
    await user.type(screen.getByPlaceholderText('密码'), 'wrong');

    await user.click(screen.getByRole('button', { name: '登 录' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });

    expect(screen.getByText('登录失败')).toBeInTheDocument();
    expect(screen.getByText('凭据不正确')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockSetCredentials).not.toHaveBeenCalled();
  });
});

