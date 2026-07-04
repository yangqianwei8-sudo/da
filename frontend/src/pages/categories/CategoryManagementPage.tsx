import { Button, Card, List, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useCategoryList } from '../../services/categoryService';

const CategoryManagementPage = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useCategoryList({ page, pageSize: 20 });

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card
        title="档案分类"
        extra={
          <Button type="primary" disabled>
            新建分类（开发中）
          </Button>
        }
        loading={isLoading}
      >
        <List
          dataSource={data?.items ?? []}
          pagination={{
            current: page,
            total: data?.total ?? 0,
            pageSize: data?.pageSize ?? 20,
            onChange: (next) => setPage(next),
          }}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={
                  <Space split={<Typography.Text type="secondary">｜</Typography.Text>}>
                    <Typography.Text strong>{item.code}</Typography.Text>
                    <Typography.Text>{item.name}</Typography.Text>
                  </Space>
                }
                description={item.description}
              />
              <Space direction="vertical" align="end">
                <Typography.Text type="secondary">
                  上级分类：{item.parent ? `${item.parent.code}｜${item.parent.name}` : '无'}
                </Typography.Text>
                <Space wrap>
                  {(item.children ?? []).map((child) => (
                    <Tag key={child.id} color="blue">
                      {child.code}｜{child.name}
                    </Tag>
                  ))}
                </Space>
              </Space>
            </List.Item>
          )}
        />
      </Card>
    </Space>
  );
};

export default CategoryManagementPage;

