import type { ColumnsType } from 'antd/es/table';
import {
  Button,
  Dropdown,
  Empty,
  Modal,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { MenuProps } from 'antd';
import { EditOutlined, EllipsisOutlined, EyeOutlined, InboxOutlined } from '@ant-design/icons';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Archive, ArchiveListResponse } from '../../types/archive';
import {
  primaryCategoryColorMap,
  primaryCategoryLabelMap,
  securityColorMap,
  securityLevelMap,
} from '../../constants/archiveLabels';

type ArchiveTableProps = {
  data?: ArchiveListResponse;
  loading?: boolean;
  onChangePage: (page: number, pageSize: number) => void;
  allowManage?: boolean;
  onEdit?: (archive: Archive) => void;
  onDelete?: (archive: Archive) => void;
  onShelve?: (archive: Archive) => void;
  deletingId?: string | null;
};

const ArchiveTable = ({
  data,
  loading,
  onChangePage,
  allowManage,
  onEdit,
  onDelete,
  onShelve,
  deletingId,
}: ArchiveTableProps) => {
  const navigate = useNavigate();

  const columns: ColumnsType<Archive> = useMemo(() => {
    const baseColumns: ColumnsType<Archive> = [
      {
        title: '档号',
        dataIndex: 'archiveNo',
        width: 188,
        fixed: 'left',
        render: (value, record) => (
          <Link to={`/archives/${record.id}`} onClick={(event) => event.stopPropagation()}>
            <Typography.Text code>{value}</Typography.Text>
          </Link>
        ),
      },
      {
        title: '题名',
        dataIndex: 'title',
        ellipsis: true,
        render: (value, record) => (
          <Tooltip title={value}>
            <Typography.Text strong>{value}</Typography.Text>
          </Tooltip>
        ),
      },
      {
        title: '门类',
        dataIndex: 'primaryCategory',
        width: 108,
        render: (value: Archive['primaryCategory']) => (
          <Tag color={primaryCategoryColorMap[value]}>{primaryCategoryLabelMap[value]}</Tag>
        ),
      },
      {
        title: '分类',
        dataIndex: ['category', 'name'],
        width: 120,
        ellipsis: true,
        render: (value) => value ?? '-',
      },
      {
        title: '项目',
        width: 140,
        ellipsis: true,
        render: (_value, record) => record.project?.name ?? record.projectCode ?? '-',
      },
      {
        title: '密级',
        dataIndex: 'securityLevel',
        width: 72,
        render: (value: Archive['securityLevel']) => (
          <Tag color={securityColorMap[value]}>{securityLevelMap[value]}</Tag>
        ),
      },
      {
        title: '上架',
        width: 88,
        render: (_value, record) =>
          record.storageBoxId ? (
            <Tag color="success">已上架</Tag>
          ) : (
            <Tag color="warning">待上架</Tag>
          ),
      },
      {
        title: '存放位置',
        dataIndex: 'storageLocation',
        width: 160,
        ellipsis: true,
        render: (value?: string | null) =>
          value ? (
            <Tooltip title={value}>
              <Typography.Text type="secondary">{value}</Typography.Text>
            </Tooltip>
          ) : (
            '-'
          ),
      },
      {
        title: '形成日期',
        dataIndex: 'createdDate',
        width: 108,
        render: (value: string) => new Date(value).toLocaleDateString(),
      },
      {
        title: '页数',
        dataIndex: 'pageCount',
        width: 64,
        align: 'right',
        render: (value?: number) => value ?? 1,
      },
    ];

    if (allowManage) {
      baseColumns.push({
        title: '操作',
        key: 'actions',
        fixed: 'right',
        width: 72,
        align: 'center',
        render: (_value, record) => {
          const menuItems: MenuProps['items'] = [
            {
              key: 'view',
              icon: <EyeOutlined />,
              label: <Link to={`/archives/${record.id}`}>查看详情</Link>,
            },
            onEdit
              ? {
                  key: 'edit',
                  icon: <EditOutlined />,
                  label: '编辑档案',
                  onClick: () => onEdit(record),
                }
              : null,
            !record.storageBoxId && onShelve
              ? {
                  key: 'shelve',
                  icon: <InboxOutlined />,
                  label: '去上架',
                  onClick: () => onShelve(record),
                }
              : null,
            onDelete
              ? {
                  key: 'delete',
                  danger: true,
                  label: '删除',
                  onClick: () => {
                    Modal.confirm({
                      title: '确认删除档案',
                      content: '删除后无法恢复，确认继续？',
                      okText: '删除',
                      okButtonProps: { danger: true, loading: deletingId === record.id },
                      onOk: () => onDelete(record),
                    });
                  },
                }
              : null,
          ].filter(Boolean);

          return (
            <Dropdown menu={{ items: menuItems }} trigger={['click']}>
              <Button
                type="text"
                size="small"
                icon={<EllipsisOutlined />}
                onClick={(event) => event.stopPropagation()}
              />
            </Dropdown>
          );
        },
      });
    }

    return baseColumns;
  }, [allowManage, deletingId, onDelete, onEdit, onShelve]);

  return (
    <Table<Archive>
      rowKey="id"
      loading={loading}
      columns={columns}
      dataSource={data?.items ?? []}
      scroll={{ x: 1280 }}
      size="small"
      onRow={(record) => ({
        onClick: (event) => {
          const target = event.target as HTMLElement;
          if (target.closest('a, button, .ant-dropdown, .ant-popover, .ant-popconfirm')) {
            return;
          }
          navigate(`/archives/${record.id}`);
        },
        style: { cursor: 'pointer' },
      })}
      locale={{
        emptyText: (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="暂无匹配的档案"
            style={{ padding: '32px 0' }}
          />
        ),
      }}
      pagination={{
        current: data?.page ?? 1,
        pageSize: data?.pageSize ?? 20,
        total: data?.total ?? 0,
        showTotal: (total) => `共 ${total} 条`,
        onChange: onChangePage,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50, 100],
      }}
    />
  );
};

export default ArchiveTable;
