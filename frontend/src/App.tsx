import { App as AntdApp, Layout, Spin, Typography } from 'antd';
import { Suspense, useEffect } from 'react';
import AppRouter from './routes';
import { useAuthStore } from './store/authStore';

const { Content } = Layout;

const App = () => {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <AntdApp>
      <Layout style={{ minHeight: '100vh' }}>
        <Content>
          <Suspense
            fallback={
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '4rem',
                  gap: 16,
                }}
              >
                <Spin size="large" />
                <Typography.Text type="secondary">加载中...</Typography.Text>
              </div>
            }
          >
            <AppRouter />
          </Suspense>
        </Content>
      </Layout>
    </AntdApp>
  );
};

export default App;

