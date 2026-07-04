import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <Result
    status="404"
    title="页面不存在"
    subTitle="抱歉，您访问的页面不存在或已被移除。"
    extra={
      <Button type="primary">
        <Link to="/dashboard">返回首页</Link>
      </Button>
    }
  />
);

export default NotFoundPage;

