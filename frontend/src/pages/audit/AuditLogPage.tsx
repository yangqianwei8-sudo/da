import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import type { Dayjs } from 'dayjs';
import type { AuditLogFilters, AuditLogItem } from '../../types/auditLog';
import { useAuditLogs } from '../../services/auditLogService';

const { RangePicker } = DatePicker;

const ACTION_LABELS: Record<string, string> = {
  AUTH_LOGIN: '用户登录',
  ARCHIVE_CREATE: '创建档案',
  ARCHIVE_UPDATE: '更新档案',
  ARCHIVE_DELETE: '删除档案',
  ARCHIVE_UPLOAD_VERSION: '上传档案版本',
  BORROW_REQUEST_CREATE: '提交借阅申请',
  BORROW_REVIEW: '审批借阅申请',
  BORROW_RETURN: '归还档案',
  BORROW_CANCEL: '撤回借阅申请',
  PROJECT_CREATE: '创建项目',
  PROJECT_UPDATE: '更新项目',
  PROJECT_DELETE: '删除项目',
  CATEGORY_CREATE: '创建分类',
  CATEGORY_UPDATE: '更新分类',
  CATEGORY_DELETE: '删除分类',
};

const TARGET_LABELS: Record<string, string> = {
  USER: '用户',
  ARCHIVE: '档案',
  ARCHIVE_VERSION: '档案版本',
  BORROW_RECORD: '借阅记录',
  PROJECT: '项目',
  ARCHIVE_CATEGORY: '档案分类',
};

const ACTION_OPTIONS = Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label }));
const TARGET_OPTIONS = Object.entries(TARGET_LABELS).map(([value, label]) => ({ value, label }));

const formatActor = (record: AuditLogItem) => {
  if (!record.actor) {
    return <Tag>系统</Tag>;
  }
  const name = record.actor.fullName ?? record.actor.username;
  return (
    <Space size={4}>
      <Typography.Text>{name}</Typography.Text>
      <Typography.Text type="secondary">({record.actor.username})</Typography.Text>
    </Space>
  );
};

const formatMetadata = (metadata: AuditLogItem['metadata']) => {
  if (!metadata) {
    return '-';
  }
  if (typeof metadata === 'string') {
    return (
      <Typography.Paragraph code style={{ marginBottom: 0, maxWidth: 420 }}>
        {metadata}
      </Typography.Paragraph>
    );
  }
  return (
    <Typography.Paragraph code style={{ marginBottom: 0, maxWidth: 420, whiteSpace: 'pre-wrap' }}>
      {JSON.stringify(metadata, null, 2)}
    </Typography.Paragraph>
  );
};

const AuditLogPage = () => {
  const [form] = Form.useForm();
  const [queryParams, setQueryParams] = useState<AuditLogFilters>({
    page: 1,
    pageSize: 20,
  });

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useAuditLogs(queryParams);

  const columns: ColumnsType<AuditLogItem> = useMemo(
    () => [
      {
        title: '时间',
        dataIndex: 'createdAt',
        width: 180,
        render: (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm:ss'),
      },
      {
        title: '操作',
        dataIndex: 'action',
        width: 160,
        render: (value: string) => ACTION_LABELS[value] ?? value,
      },
      {
        title: '对象类型',
        dataIndex: 'targetType',
        width: 140,
        render: (value: string) => TARGET_LABELS[value] ?? value,
      },
      {
        title: '对象 ID',
        dataIndex: 'targetId',
        width: 200,
        render: (value?: string | null) => value ?? '-',
      },
      {
        title: '操作者',
        key: 'actor',
        width: 220,
        render: (_: unknown, record) => formatActor(record),
      },
      {
        title: 'IP 地址',
        dataIndex: 'ipAddress',
        width: 140,
        render: (value?: string | null) => value ?? '-',
      },
      {
        title: '浏览器',
        dataIndex: 'userAgent',
        ellipsis: true,
        render: (value?: string | null) =>
          value ? (
            <Tooltip title={value} placement="topLeft">
              <Typography.Text ellipsis style={{ maxWidth: 220 }}>
                {value}
              </Typography.Text>
            </Tooltip>
          ) : (
            '-'
          ),
      },
      {
        title: '详细信息',
        dataIndex: 'metadata',
        render: (value: AuditLogItem['metadata']) => formatMetadata(value),
      },
    ],
    [],
  );

  const handleSearch = (values: Record<string, unknown>) => {
    const actions = (values.actions as string[] | undefined) ?? undefined;
    const targetTypes = (values.targetTypes as string[] | undefined) ?? undefined;
    const actorId = (values.actorId as string | undefined) ?? undefined;
    const search = (values.search as string | undefined)?.trim() || undefined;

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      actions,
      targetTypes,
      actorId,
      search,
      from: dateRange?.[0]?.toISOString(),
      to: dateRange?.[1]?.toISOString(),
    }));
  };

  const handleReset = () => {
    form.resetFields();
    setDateRange(null);
    setQueryParams({ page: 1, pageSize: queryParams.pageSize ?? 20 });
  };

  const handleDateChange = (value: [Dayjs | null, Dayjs | null] | null) => {
    setDateRange(value);
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      from: value?.[0]?.toISOString(),
      to: value?.[1]?.toISOString(),
    }));
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="筛选条件">
            <Form form={form} layout="vertical" onFinish={handleSearch} initialValues={{ actions: queryParams.actions, targetTypes: queryParams.targetTypes }}>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="actions" label="操作类型">
                    <Select mode="multiple" allowClear placeholder="全部" options={ACTION_OPTIONS} maxTagCount="responsive" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="targetTypes" label="对象类型">
                    <Select mode="multiple" allowClear placeholder="全部" options={TARGET_OPTIONS} maxTagCount="responsive" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="actorId" label="操作者 ID">
                    <Input placeholder="输入用户 ID" allowClear />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="时间范围">
                    <RangePicker
                      style={{ width: '100%' }}
                      showTime
                      value={dateRange}
                      onChange={handleDateChange}
                      allowClear
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="search" label="关键字">
                    <Input placeholder="支持操作、对象、元数据模糊搜索" allowClear />
                  </Form.Item>
                </Col>
              </Row>
              <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button onClick={handleReset}>重置</Button>
                <Button type="primary" htmlType="submit" loading={isFetching}>
                  查询
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="操作统计" loading={isLoading} bodyStyle={{ minHeight: 240 }}>
            {data ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Row gutter={16}>
                  <Col span={12}>
                    <Statistic title="记录总数" value={data.total} suffix="条" />
                  </Col>
                  <Col span={12}>
                    <Statistic title="操作类型数" value={data.stats.actions.length} suffix="种" />
                  </Col>
                </Row>
                <div>
                  <Typography.Title level={5} style={{ marginTop: 16 }}>
                    高频操作
                  </Typography.Title>
                  {data.stats.actions.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
                  ) : (
                    <Space direction="vertical" style={{ width: '100%' }}>
                      {data.stats.actions.map((item) => (
                        <div key={item.action} style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography.Text>{ACTION_LABELS[item.action] ?? item.action}</Typography.Text>
                          <Typography.Text strong>{item.count}</Typography.Text>
                        </div>
                      ))}
                    </Space>
                  )}
                </div>
                <div>
                  <Typography.Title level={5} style={{ marginTop: 16 }}>
                    活跃操作者
                  </Typography.Title>
                  {data.stats.actors.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
                  ) : (
                    <Space direction="vertical" style={{ width: '100%' }}>
                      {data.stats.actors.map((item) => (
                        <div key={item.actorId ?? 'system'} style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography.Text>
                            {item.actor
                              ? item.actor.fullName ?? item.actor.username
                              : '系统'}
                          </Typography.Text>
                          <Typography.Text strong>{item.count}</Typography.Text>
                        </div>
                      ))}
                    </Space>
                  )}
                </div>
              </Space>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
            )}
          </Card>
        </Col>
      </Row>

      {isError ? (
        <Alert
          type="error"
          message="获取审计日志失败"
          description={error instanceof Error ? error.message : '请稍后重试'}
          showIcon
          action={
            <Button size="small" onClick={() => refetch()}>
              重试
            </Button>
          }
        />
      ) : null}

      <Card title="审计日志" bodyStyle={{ padding: 0 }}>
        <Table<AuditLogItem>
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isLoading || isFetching}
          pagination={{
            current: data?.page ?? queryParams.page,
            pageSize: data?.pageSize ?? queryParams.pageSize ?? 20,
            total: data?.total ?? 0,
            showSizeChanger: true,
            onChange: (page, pageSize) => {
              setQueryParams((prev) => ({
                ...prev,
                page,
                pageSize,
              }));
            },
          }}
          locale={{
            emptyText: isLoading ? '加载中...' : '暂无记录',
          }}
          scroll={{ x: 1200 }}
        />
      </Card>
    </Space>
  );
};

export default AuditLogPage;
