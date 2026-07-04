import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, Line, Pie } from '@ant-design/plots';
import { Card, Col, Empty, Row, Statistic, Tag, Typography, Button } from 'antd';
import { useDashboardSummary } from '../services/dashboardService';
import type { DashboardSummary } from '../types/dashboard';
import type { NavigateFunction } from 'react-router-dom';

const { Title, Text } = Typography;

const chartColors = {
  primary: '#1d2c5b',
  secondary: '#c41f25',
  accent: '#1d7a85',
  success: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
};

type MetricKey = keyof DashboardSummary['totals'];

type MetricConfig = {
  key: MetricKey;
  title: string;
  suffix: string;
  description: string;
  icon: string;
  color: string;
  route?: string;
  showTrend?: boolean;
  isAlert?: boolean;
};

const METRIC_CONFIGS: MetricConfig[] = [
  {
    key: 'archiveTotal',
    title: '档案总数',
    suffix: '份',
    description: '系统内全部档案数量',
    icon: '📊',
    color: chartColors.primary,
    route: '/archives',
  },
  {
    key: 'recentArchives',
    title: '近30天归档',
    suffix: '份',
    description: '最近一个月新增档案',
    icon: '📝',
    color: chartColors.accent,
    showTrend: true,
    route: '/archives?filter=recent30',
  },
  {
    key: 'borrowCount',
    title: '借阅次数',
    suffix: '次',
    description: '借阅流程启动总次数',
    icon: '📤',
    color: chartColors.primary,
    route: '/borrows?status=all',
  },
  {
    key: 'overdueArchives',
    title: '逾期档案',
    suffix: '份',
    description: '需要优先催办的借阅',
    icon: '⚠️',
    color: chartColors.error,
    isAlert: true,
    route: '/borrows?status=overdue',
  },
  {
    key: 'projectTotal',
    title: '项目总数',
    suffix: '个',
    description: '所有已备案项目',
    icon: '🏢',
    color: chartColors.accent,
    route: '/projects',
  },
  {
    key: 'activeProjects',
    title: '进行中项目',
    suffix: '个',
    description: '状态非归档的项目',
    icon: '🚀',
    color: chartColors.success,
    route: '/projects?filter=active',
  },
  {
    key: 'pendingBorrow',
    title: '待审批借阅',
    suffix: '次',
    description: '等待批复的申请',
    icon: '⏳',
    color: chartColors.warning,
    route: '/borrows?status=pending',
  },
  {
    key: 'returnedThisMonth',
    title: '本月归还',
    suffix: '次',
    description: '本月完成归还数量',
    icon: '✅',
    color: chartColors.success,
    route: '/borrows?filter=returnedThisMonth',
  },
];

type PlotElementEvent = {
  data?: {
    data?: {
      type?: string;
      status?: string;
      name?: string;
    };
  };
};

const getChartConfigs = (data: DashboardSummary | undefined, navigate: NavigateFunction) => ({
  archiveDistribution: {
    data: data?.archiveDistribution || [],
    angleField: 'value',
    colorField: 'type',
    radius: 0.8,
    color: [
      chartColors.primary,
      chartColors.secondary,
      chartColors.accent,
      '#1e88e5',
      '#8c90a6',
      '#f59e0b',
    ],
    label: {
      type: 'outer',
      content: '{name} {percentage}',
    },
    legend: {
      position: 'right',
      layout: 'vertical',
    },
    interactions: [{ type: 'element-active' }],
    onReady: (plot: { on: (event: string, handler: (event: PlotElementEvent) => void) => void }) => {
      plot.on('element:click', (e: PlotElementEvent) => {
        const type = e.data?.data?.type;
        if (type) {
          navigate(`/archives?category=${encodeURIComponent(type)}`);
        }
      });
    },
  },
  borrowTrend: {
    data: data?.borrowTrend || [],
    xField: 'month',
    yField: 'value',
    seriesField: 'type',
    smooth: true,
    point: {
      size: 4,
      shape: 'circle',
      style: {
        fill: '#ffffff',
        stroke: chartColors.primary,
        lineWidth: 2,
      },
    },
    lineStyle: {
      lineWidth: 3,
    },
    color: [chartColors.primary, chartColors.secondary, chartColors.accent],
    legend: {
      position: 'top',
    },
    onReady: (plot: { on: (event: string, handler: () => void) => void }) => {
      plot.on('element:click', () => {
        navigate('/borrows');
      });
    },
  },
  archiveGrowth: {
    data: data?.archiveGrowth || [],
    xField: 'month',
    yField: 'value',
    color: chartColors.secondary,
    smooth: true,
    point: {
      size: 4,
      shape: 'circle',
      style: {
        fill: chartColors.secondary,
        stroke: '#ffffff',
        lineWidth: 2,
      },
    },
    lineStyle: {
      lineWidth: 3,
    },
    interactions: [{ type: 'element-active' }],
  },
  borrowStatus: {
    data: data?.borrowStatusDistribution || [],
    angleField: 'value',
    colorField: 'status',
    radius: 0.9,
    innerRadius: 0.6,
    color: [chartColors.success, chartColors.warning, chartColors.error, chartColors.primary],
    legend: {
      position: 'right',
      layout: 'vertical',
    },
    label: {
      type: 'outer',
      content: '{name} {value}',
    },
    interactions: [{ type: 'element-active' }],
    onReady: (plot: { on: (event: string, handler: (event: PlotElementEvent) => void) => void }) => {
      plot.on('element:click', (e: PlotElementEvent) => {
        const status = e.data?.data?.status;
        if (status) {
          navigate(`/borrows?status=${status.toLowerCase()}`);
        }
      });
    },
  },
  topProjects: {
    data: data?.topProjects || [],
    xField: 'value',
    yField: 'name',
    color: chartColors.primary,
    legend: false,
    meta: {
      value: { alias: '档案数量' },
      name: { alias: '项目名称' },
    },
    interactions: [{ type: 'element-active' }],
    onReady: (plot: { on: (event: string, handler: (event: PlotElementEvent) => void) => void }) => {
      plot.on('element:click', (e: PlotElementEvent) => {
        const projectName = e.data?.data?.name;
        if (projectName) {
          navigate(`/archives?project=${encodeURIComponent(projectName)}`);
        }
      });
    },
  },
});

type ChartPlaceholderProps = {
  description?: string;
  showAction?: boolean;
  onAction?: () => void;
};

const ChartPlaceholder = ({
  description = '暂无数据',
  showAction = false,
  onAction,
}: ChartPlaceholderProps) => (
  <div style={{ textAlign: 'center', padding: '40px 0' }}>
    <Empty description={description} image={Empty.PRESENTED_IMAGE_SIMPLE} />
    {showAction && onAction && (
      <Button type="primary" onClick={onAction} style={{ marginTop: 16 }}>
        立即添加
      </Button>
    )}
  </div>
);

type MetricCardProps = {
  config: MetricConfig;
  value: number;
  loading: boolean;
  onClick?: () => void;
};

const MetricCard = ({ config, value, loading, onClick }: MetricCardProps) => (
  <Card
    hoverable
    bordered={false}
    loading={loading}
    className={`stat-card ${config.isAlert ? 'stat-card--alert' : ''}`}
    onClick={onClick}
    style={{ cursor: onClick ? 'pointer' : 'default' }}
  >
    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 8 }}>
      <span style={{ fontSize: '24px', marginRight: 8 }}>{config.icon}</span>
      <Text className="stat-card__title" style={{ flex: 1 }}>
        {config.title}
      </Text>
    </div>
    <Statistic
      value={value}
      suffix={config.suffix}
      valueStyle={{
        color: config.isAlert ? '#ffffff' : config.color,
        fontSize: '32px',
      }}
    />
    <Text
      type="secondary"
      className="stat-card__desc"
      style={{ color: config.isAlert ? 'rgba(255,255,255,0.8)' : undefined }}
    >
      {config.description}
    </Text>
  </Card>
);

type ChartCardProps = {
  title: string;
  children: React.ReactNode;
  loading: boolean;
  data?: unknown[];
  showAction?: boolean;
  onAction?: () => void;
};

const ChartCard = ({
  title,
  children,
  loading,
  data: _data,
  showAction = false,
  onAction,
}: ChartCardProps) => (
  <Card
    title={title}
    bordered={false}
    loading={loading}
    className="dashboard-card"
    extra={
      showAction && (
        <Button type="link" size="small" onClick={onAction}>
          查看详情
        </Button>
      )
    }
  >
    {children}
  </Card>
);

const DashboardPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useDashboardSummary();

  const totals = data?.totals ?? {
    archiveTotal: 0,
    recentArchives: 0,
    borrowCount: 0,
    overdueArchives: 0,
    projectTotal: 0,
    activeProjects: 0,
    pendingBorrow: 0,
    returnedThisMonth: 0,
  };

  const chartConfigs = useMemo(() => getChartConfigs(data, navigate), [data, navigate]);

  const handleMetricClick = (config: MetricConfig) => {
    if (config.route) {
      navigate(config.route);
    }
  };

  if (error) {
    return (
      <div className="dashboard-page">
        <Card bordered={false}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <div>
                <div>数据加载失败</div>
                <Text type="secondary">请检查网络连接或刷新页面重试</Text>
              </div>
            }
          >
            <Button type="primary" onClick={() => window.location.reload()}>
              刷新页面
            </Button>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <Card className="dashboard-hero" bordered={false} loading={isLoading}>
        <div className="dashboard-hero__header">
          <div>
            <Title level={3} className="dashboard-hero__title">
              档案管理驾驶舱
            </Title>
            <Text className="dashboard-hero__subtitle">实时掌握档案与借阅运行状态</Text>
          </div>
          <div className="dashboard-hero__tags">
            <Tag color="gold">今日监控</Tag>
            <Tag color={totals.overdueArchives > 0 ? 'red' : 'blue'}>
              逾期 {totals.overdueArchives} 份
            </Tag>
            <Tag color="green">本月归还 {totals.returnedThisMonth} 次</Tag>
          </div>
        </div>
      </Card>

      <Row gutter={[16, 16]} className="dashboard-grid">
        {METRIC_CONFIGS.map((config) => (
          <Col key={config.key} xs={24} sm={12} md={8} lg={6}>
            <MetricCard
              config={config}
              value={totals[config.key as keyof typeof totals] as number}
              loading={isLoading}
              onClick={() => handleMetricClick(config)}
            />
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <ChartCard
            title="档案分类分布"
            loading={isLoading}
            data={data?.archiveDistribution || []}
            showAction={true}
            onAction={() => navigate('/archives')}
          >
            {data?.archiveDistribution?.length ? (
              <Pie {...chartConfigs.archiveDistribution} />
            ) : (
              <ChartPlaceholder
                description="暂无档案分类数据"
                showAction={true}
                onAction={() => navigate('/archives/create')}
              />
            )}
          </ChartCard>
        </Col>

        <Col xs={24} lg={12}>
          <ChartCard
            title="借阅趋势分析"
            loading={isLoading}
            data={data?.borrowTrend || []}
            showAction={true}
            onAction={() => navigate('/borrows')}
          >
            {data?.borrowTrend?.length ? (
              <Line {...chartConfigs.borrowTrend} />
            ) : (
              <ChartPlaceholder
                description="暂无借阅数据"
                showAction={true}
                onAction={() => navigate('/archives')}
              />
            )}
          </ChartCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={8}>
          <ChartCard
            title="档案归档走势"
            loading={isLoading}
            data={data?.archiveGrowth || []}
          >
            {data?.archiveGrowth?.length ? (
              <Line {...chartConfigs.archiveGrowth} />
            ) : (
              <ChartPlaceholder description="暂无归档趋势数据" />
            )}
          </ChartCard>
        </Col>

        <Col xs={24} lg={8}>
          <ChartCard
            title="借阅状态分布"
            loading={isLoading}
            data={data?.borrowStatusDistribution || []}
            showAction={true}
            onAction={() => navigate('/borrows')}
          >
            {data?.borrowStatusDistribution?.length ? (
              <Pie {...chartConfigs.borrowStatus} />
            ) : (
              <ChartPlaceholder description="暂无借阅状态数据" />
            )}
          </ChartCard>
        </Col>

        <Col xs={24} lg={8}>
          <ChartCard
            title="项目档案排行"
            loading={isLoading}
            data={data?.topProjects || []}
            showAction={true}
            onAction={() => navigate('/projects')}
          >
            {data?.topProjects?.length ? (
              <Bar {...chartConfigs.topProjects} />
            ) : (
              <ChartPlaceholder description="暂无项目档案数据" />
            )}
          </ChartCard>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;

