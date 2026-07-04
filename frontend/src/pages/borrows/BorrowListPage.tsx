import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, message, Select, Typography, Popconfirm } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import {
  useBorrowList,
  approveBorrowRequest,
  markBorrowReturned,
  cancelBorrowRequest,
} from '../../services/borrowService';
import type { BorrowFilters, BorrowRecord, BorrowStatus } from '../../types/borrow';
import { useAuthStore } from '../../store/authStore';
import BorrowApprovalModal from '../../components/borrows/BorrowApprovalModal';

const statusLabels: Record<BorrowRecord['status'], string> = {
  PENDING: '待审批',
  APPROVED: '已批准',
  BORROWED: '在借',
  RETURNED: '已归还',
  OVERDUE: '逾期',
  REJECTED: '已驳回',
  CANCELLED: '已撤销',
};

const statusColors: Record<BorrowRecord['status'], string> = {
  PENDING: 'processing',
  APPROVED: 'success',
  BORROWED: 'warning',
  RETURNED: 'default',
  OVERDUE: 'error',
  REJECTED: 'error',
  CANCELLED: 'default',
};

const isBorrowStatus = (value: string): value is BorrowStatus =>
  Object.prototype.hasOwnProperty.call(statusLabels, value);

const BorrowListPage = () => {
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState<BorrowFilters>({
    page: 1,
    pageSize: 20,
    status: ['PENDING', 'BORROWED'],
  });
  const { data, isLoading, isFetching, refetch } = useBorrowList(filters);
  const [searchParams, setSearchParams] = useSearchParams();
  const statusPreset = useMemo(() => searchParams.get('status'), [searchParams]);
  const filterPreset = useMemo(() => searchParams.get('filter'), [searchParams]);
  const [activePreset, setActivePreset] = useState<'returnedThisMonth' | null>(null);
  const isManager = useMemo(
    () => user?.roles.some((role) => ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER'].includes(role)) ?? false,
    [user?.roles],
  );
  useEffect(() => {
    setFilters((prev: BorrowFilters) => ({
      ...prev,
      borrowerOnly: isManager ? undefined : true,
    }));
  }, [isManager]);
  const [messageApi, contextHolder] = message.useMessage();
  const [processingId, setProcessingId] = useState<string | null>(null);
  useEffect(() => {
    if (!statusPreset) return;
    const tokens = statusPreset
      .split(',')
      .map((value) => value.trim().toUpperCase())
      .filter(Boolean);
    if (tokens.includes('ALL')) {
      setFilters((prev: BorrowFilters) => ({
        ...prev,
        status: undefined,
        page: 1,
      }));
    } else {
      const normalized = tokens.filter((value): value is BorrowStatus => isBorrowStatus(value));
      if (normalized.length) {
        setFilters((prev: BorrowFilters) => ({
          ...prev,
          status: normalized,
          page: 1,
        }));
      }
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    setSearchParams(nextParams, { replace: true });
  }, [statusPreset, searchParams, setSearchParams]);

  useEffect(() => {
    if (!filterPreset) return;
    const preset = filterPreset.toLowerCase();
    if (preset === 'returnedthismonth') {
      const startOfMonth = dayjs().startOf('month').startOf('day').toISOString();
      const endOfMonth = dayjs().endOf('month').endOf('day').toISOString();
      setFilters((prev: BorrowFilters) => ({
        ...prev,
        status: ['RETURNED'],
        returnedFrom: startOfMonth,
        returnedTo: endOfMonth,
        page: 1,
      }));
      setActivePreset('returnedThisMonth');
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('filter');
    setSearchParams(nextParams, { replace: true });
  }, [filterPreset, searchParams, setSearchParams]);

  const [approvalState, setApprovalState] = useState<{
    open: boolean;
    mode: 'approve' | 'reject';
    record: BorrowRecord | null;
  }>({ open: false, mode: 'approve', record: null });

  const handleFilterStatus = useCallback(
    (values: string[]) => {
      setFilters((prev: BorrowFilters) => {
        const next: BorrowFilters = {
          ...prev,
          status: values.length ? (values as BorrowStatus[]) : undefined,
          page: 1,
        };
        if (activePreset) {
          next.returnedFrom = undefined;
          next.returnedTo = undefined;
        }
        return next;
      });
      if (activePreset) {
        setActivePreset(null);
      }
    },
    [activePreset],
  );

  const handleOpenApproval = useCallback((record: BorrowRecord, mode: 'approve' | 'reject') => {
    setApprovalState({ open: true, mode, record });
  }, []);

  const handleSubmitApproval = useCallback(
    async (payload: { plannedReturn?: string; comment?: string }) => {
      if (!approvalState.record) return;
      setProcessingId(approvalState.record.id);
      try {
        await approveBorrowRequest(approvalState.record.id, {
          approved: approvalState.mode === 'approve',
          plannedReturn: payload.plannedReturn,
          comment: payload.comment,
        });
        messageApi.success(approvalState.mode === 'approve' ? '已审批通过' : '已驳回');
        setApprovalState({ open: false, mode: 'approve', record: null });
        await refetch();
      } catch (error) {
        messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
      } finally {
        setProcessingId(null);
      }
    },
    [approvalState, messageApi, refetch],
  );

  const handleReturn = useCallback(async (record: BorrowRecord) => {
    setProcessingId(record.id);
    try {
      await markBorrowReturned(record.id, {});
      messageApi.success('已标记归还');
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
    } finally {
      setProcessingId(null);
    }
  }, [messageApi, refetch]);

  const handleCancel = useCallback(async (record: BorrowRecord) => {
    setProcessingId(record.id);
    try {
      await cancelBorrowRequest(record.id);
      messageApi.success('已撤回申请');
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
    } finally {
      setProcessingId(null);
    }
  }, [messageApi, refetch]);

  const handleClearPreset = useCallback(() => {
    setActivePreset(null);
    setFilters({
      page: 1,
      pageSize: 20,
      status: ['PENDING', 'BORROWED'],
    });
  }, []);

  const columns: ColumnsType<BorrowRecord> = useMemo(
    () => [
      {
        title: '档案编号',
        dataIndex: ['archive', 'archiveNo'],
        render: (_: string, record: BorrowRecord) =>
          record.archive ? `${record.archive.archiveNo}` : '未知档案',
      },
      {
        title: '档案题名',
        dataIndex: ['archive', 'title'],
        width: 240,
      },
      {
        title: '借阅人',
        dataIndex: 'borrowerName',
      },
      {
        title: '借阅方式',
        dataIndex: 'borrowMethod',
      },
      {
        title: '借阅用途',
        dataIndex: 'purpose',
        ellipsis: true,
        render: (value?: string) => value ?? '-',
      },
      {
        title: '状态',
        dataIndex: 'status',
        render: (value: BorrowRecord['status']) => (
          <Tag color={statusColors[value]}>{statusLabels[value]}</Tag>
        ),
      },
      {
        title: '申请时间',
        dataIndex: 'createdAt',
        render: (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm'),
      },
      {
        title: '计划归还',
        dataIndex: 'plannedReturn',
        render: (value?: string) => (value ? dayjs(value).format('YYYY-MM-DD') : '-'),
      },
      {
        title: '实际归还',
        dataIndex: 'actualReturn',
        render: (value?: string) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-'),
      },
      {
        title: '操作',
        key: 'actions',
        render: (_: unknown, record: BorrowRecord) => {
          if (record.status === 'PENDING') {
            if (isManager) {
              return (
                <Space>
                  <Button
                    size="small"
                    type="primary"
                    loading={processingId === record.id}
                    onClick={() => handleOpenApproval(record, 'approve')}
                  >
                    同意
                  </Button>
                  <Button
                    size="small"
                    danger
                    loading={processingId === record.id}
                    onClick={() => handleOpenApproval(record, 'reject')}
                  >
                    驳回
                  </Button>
                </Space>
              );
            }
            if (record.borrowerId === user?.id) {
              return (
                <Button
                  size="small"
                  danger
                  type="link"
                  loading={processingId === record.id}
                  onClick={() => handleCancel(record)}
                >
                  撤回申请
                </Button>
              );
            }
          }

          if (!isManager) {
            return null;
          }

          if (['BORROWED', 'APPROVED', 'OVERDUE'].includes(record.status) && isManager) {
            return (
              <Popconfirm
                title="确认归还"
                description="确认档案已归还？"
                onConfirm={() => handleReturn(record)}
                okButtonProps={{ loading: processingId === record.id }}
              >
                <Button size="small" type="primary">
                  标记归还
                </Button>
              </Popconfirm>
            );
          }
          return null;
        },
      },
    ],
    [handleOpenApproval, handleReturn, handleCancel, isManager, processingId, user?.id],
  );

  return (
    <Card
      title="档案借阅管理"
      extra={
        <Space size={16} wrap>
          {activePreset === 'returnedThisMonth' && (
            <Space>
              <Tag color="green">筛选：本月归还</Tag>
              <Button type="link" size="small" onClick={handleClearPreset}>
                清除筛选
              </Button>
            </Space>
          )}
          <Space>
            <Typography.Text>过滤状态：</Typography.Text>
            <Select
              mode="multiple"
              allowClear
              placeholder="选择状态"
              style={{ minWidth: 200 }}
              value={filters.status}
              onChange={handleFilterStatus}
              options={Object.entries(statusLabels).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </Space>
        </Space>
      }
    >
      {contextHolder}
      <Table<BorrowRecord>
        rowKey="id"
        loading={isLoading || isFetching}
        dataSource={data?.items ?? []}
        columns={columns}
        rowClassName={(record) => (record.status === 'OVERDUE' ? 'row-overdue' : '')}
        pagination={{
          current: data?.page ?? filters.page,
          pageSize: data?.pageSize ?? filters.pageSize,
          total: data?.total ?? 0,
          showSizeChanger: true,
          onChange: (page, pageSize) =>
            setFilters((prev: BorrowFilters) => ({ ...prev, page, pageSize })),
        }}
        bordered
      />
      <BorrowApprovalModal
        open={approvalState.open}
        mode={approvalState.mode}
        record={approvalState.record}
        loading={processingId === approvalState.record?.id}
        onSubmit={handleSubmitApproval}
        onCancel={() => setApprovalState({ open: false, mode: 'approve', record: null })}
      />
    </Card>
  );
};

export default BorrowListPage;

