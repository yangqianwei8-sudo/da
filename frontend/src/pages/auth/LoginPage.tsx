import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';

type LoginFormValues = {
  username: string;
  password: string;
};

const LoginPage = () => {
  const navigate = useNavigate();
  const setCredentials = useAuthStore((state) => state.setCredentials);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFinish = async (values: LoginFormValues) => {
    setLoading(true);
    setError(null);
    try {
      const result = await login(values);
      setCredentials(result);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '登录失败，请检查用户名或密码后重试。',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'linear-gradient(135deg, rgba(30,136,229,0.1) 0%, rgba(30,136,229,0.25) 100%)',
        padding: 16,
      }}
    >
      <Card style={{ width: 380, boxShadow: '0 12px 40px rgba(15,23,42,0.15)' }}>
        <Typography.Title level={3} style={{ textAlign: 'center' }}>
          维海科技档案系统
        </Typography.Title>
        <Typography.Paragraph style={{ textAlign: 'center', color: '#6b7280' }}>
          请输入账号密码登录
        </Typography.Paragraph>

        {error ? (
          <Alert
            message="登录失败"
            description={error}
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        ) : null}

        <Form<LoginFormValues> layout="vertical" onFinish={handleFinish}>
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
              size="large"
              autoComplete="username"
            />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
              size="large"
              autoComplete="current-password"
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            登录
          </Button>
          <Typography.Paragraph
            style={{ marginTop: 16, textAlign: 'center', color: '#9ca3af' }}
          >
            默认管理员账号：admin / admin123
          </Typography.Paragraph>
        </Form>
      </Card>
    </div>
  );
};

export default LoginPage;

