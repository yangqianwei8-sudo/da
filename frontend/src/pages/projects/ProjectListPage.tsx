import { Button, Card, List, Space, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProjectList } from '../../services/projectService';
import type { ProjectStatus } from '../../types/project';

const ProjectListPage = () => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const filterPreset = searchParams.get('filter');
  const { data, isLoading } = useProjectList({ page, pageSize: 12 });

  useEffect(() => {
    if (!filterPreset) return;
    const preset = filterPreset.toLowerCase();
    const presetStatus: Record<string, ProjectStatus> = {
      active: 'ACTIVE',
    };
    const nextStatus = presetStatus[preset];
    if (nextStatus) {
      setStatusFilter(nextStatus);
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('filter');
    setSearchParams(nextParams, { replace: true });
  }, [filterPreset, searchParams, setSearchParams]);

  const filteredProjects = useMemo(() => {
    const items = data?.items ?? [];
    if (!statusFilter) return items;
    return items.filter((project) => project.status === statusFilter);
  }, [data?.items, statusFilter]);

  const handleResetFilter = () => setStatusFilter(null);

  return (
    <Card
      title="项目档案概览"
      loading={isLoading}
      extra={
        statusFilter ? (
          <Space>
            <Tag color="green">筛选：进行中项目</Tag>
            <Button type="link" onClick={handleResetFilter}>
              清除筛选
            </Button>
          </Space>
        ) : null
      }
    >
      <List
        itemLayout="vertical"
        dataSource={filteredProjects}
        pagination={{
          current: page,
          total: data?.total ?? 0,
          pageSize: data?.pageSize ?? 12,
          onChange: (nextPage) => setPage(nextPage),
        }}
        renderItem={(project) => (
          <List.Item key={project.id}>
            <List.Item.Meta
              title={`${project.code}｜${project.name}`}
              description={
                <Space size={8}>
                  <Tag color="blue">{project.status}</Tag>
                  {project.orgUnit ? (
                    <Typography.Text type="secondary">
                      {project.orgUnit.code}｜{project.orgUnit.name}
                    </Typography.Text>
                  ) : null}
                </Space>
              }
            />
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Typography.Paragraph type="secondary">
                {project.description ?? '暂无项目描述。'}
              </Typography.Paragraph>
              <Space wrap>
                {(project.archives ?? []).map((archive) => (
                  <Tag key={archive.id} color="geekblue">
                    {archive.archiveNo}｜{archive.title}
                  </Tag>
                ))}
              </Space>
            </Space>
          </List.Item>
        )}
      />
    </Card>
  );
};

export default ProjectListPage;

