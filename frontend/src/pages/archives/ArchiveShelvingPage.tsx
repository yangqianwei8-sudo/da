import { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Input,
  Popconfirm,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { InboxOutlined, SearchOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import ArchiveShelvingModal from '../../components/archives/ArchiveShelvingModal';
import {
  useArchiveShelvingList,
  useShelveArchives,
  useUnshelveArchive,
} from '../../services/archiveService';
import type { Archive, ArchiveQueryParams } from '../../types/archive';

const primaryCategoryLabelMap: Record<Archive['primaryCategory'], string> = {
  PROJECT: '项目档案',
  CUSTOMER: '客户档案',
  ADMIN: '行政档案',
  HR: '人事档案',
  FINANCE: '财务档案',
  AUDIO_VISUAL: '声像档案',
  PHYSICAL: '实物档案',
};

const ArchiveShelvingPage = () => {
  const [activeTab, setActiveTab] = useState<'UNSHELVED' | 'SHELVED'>('UNSHELVED');
  const [params, setParams] = useState<ArchiveQueryParams>({
    page: 1,
    pageSize: 20,
    shelvingStatus: 'UNSHELVED',
  });
  const [searchText, setSearchText] = useState('');
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [selectedArchives, setSelectedArchives] = useState<Archive[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalArchives, setModalArchives] = useState<Archive[]>([]);

  const { data, isLoading, isFetching, refetch } = useArchiveShelvingList(params);
  const shelveMutation = useShelveArchives();
  const unshelveMutation = useUnshelveArchive();

  const pendingTotal = activeTab === 'UNSHELVED' ? data?.total ?? 0 : undefined;

  const openShelvingModal = (archives: Archive[]) => {
    setModalArchives(archives);
    setModalOpen(true);
  };

  const handleSearch = () => {
    setParams((prev) => ({
      ...prev,
      search: searchText.trim() || undefined,
      page: 1,
    }));
    setSelectedRowKeys([]);
    setSelectedArchives([]);
  };

  const handleTabChange = (key: string) => {
    const shelvingStatus = key as 'UNSHELVED' | 'SHELVED';
    setActiveTab(shelvingStatus);
    setParams((prev) => ({
      ...prev,
      shelvingStatus,
      page: 1,
    }));
    setSelectedRowKeys([]);
    setSelectedArchives([]);
  };

  const handleShelvingSubmit = async (storageBoxId: string) => {
    await shelveMutation.mutateAsync({
      archiveIds: modalArchives.map((archive) => archive.id),
      storageBoxId,
    });
    message.success(
      modalArchives.length > 1
        ? `已成功上架 ${modalArchives.length} 份档案`
        : '档案上架成功',
    );
    setModalOpen(false);
    setModalArchives([]);
    setSelectedRowKeys([]);
    setSelectedArchives([]);
    await refetch();
  };

  const handleUnshelve = async (archive: Archive) => {
    try {
      await unshelveMutation.mutateAsync(archive.id);
      message.success(`档案 ${archive.archiveNo} 已下架`);
      await refetch();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '下架失败，请稍后再试');
    }
  };

  const columns: ColumnsType<Archive> = useMemo(() => {
    const baseColumns: ColumnsType<Archive> = [
      {
        title: '档号',
        dataIndex: 'archiveNo',
        width: 180,
        render: (value, record) => <Link to={`/archives/${record.id}`}>{value}</Link>,
      },
      {
        title: '题名',
        dataIndex: 'title',
        ellipsis: true,
      },
      {
        title: '门类',
        dataIndex: 'primaryCategory',
        width: 110,
        render: (value: Archive['primaryCategory']) => primaryCategoryLabelMap[value],
      },
      {
        title: '分类',
        dataIndex: ['category', 'name'],
        width: 140,
        render: (value) => value ?? '-',
      },
      {
        title: '页数',
        dataIndex: 'pageCount',
        width: 80,
        render: (value?: number) => `${value ?? 1} 页`,
      },
      {
        title: '归档日期',
        dataIndex: 'archiveDate',
        width: 120,
        render: (value: string) => new Date(value).toLocaleDateString(),
      },
    ];

    if (activeTab === 'SHELVED') {
      baseColumns.push({
        title: '存放位置',
        dataIndex: 'storageLocation',
        ellipsis: true,
        render: (value?: string | null) => value ?? '-',
      });
    }

    baseColumns.push({
      title: '操作',
      key: 'actions',
      width: activeTab === 'UNSHELVED' ? 100 : 120,
      fixed: 'right',
      render: (_value, record) =>
        activeTab === 'UNSHELVED' ? (
          <Button type="link" size="small" onClick={() => openShelvingModal([record])}>
            上架
          </Button>
        ) : (
          <Popconfirm
            title="确认下架"
            description="下架后档案将移出当前文件盒，可稍后在待上架列表重新分配位置。"
            onConfirm={() => handleUnshelve(record)}
            okButtonProps={{ loading: unshelveMutation.isPending }}
          >
            <Button type="link" size="small" danger loading={unshelveMutation.isPending}>
              下架
            </Button>
          </Popconfirm>
        ),
    });

    return baseColumns;
  }, [activeTab, unshelveMutation.isPending]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            <InboxOutlined style={{ marginRight: 8 }} />
            档案上架
          </Typography.Title>
          <Typography.Text type="secondary">
            集中处理待上架档案：手动选择或自动匹配文件盒，支持批量上架到同一位置。
          </Typography.Text>
        </Space>
      </Card>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={[
            {
              key: 'UNSHELVED',
              label: `待上架${pendingTotal != null ? ` (${pendingTotal})` : ''}`,
            },
            {
              key: 'SHELVED',
              label: '已上架',
            },
          ]}
        />

        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            placeholder="搜索档号、题名、关键词"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 280 }}
          />
          <Button onClick={handleSearch}>搜索</Button>
          {activeTab === 'UNSHELVED' ? (
            <Button
              type="primary"
              disabled={selectedArchives.length === 0}
              onClick={() => openShelvingModal(selectedArchives)}
            >
              批量上架{selectedArchives.length > 0 ? ` (${selectedArchives.length})` : ''}
            </Button>
          ) : null}
        </Space>

        <Table<Archive>
          rowKey="id"
          loading={isLoading || isFetching}
          columns={columns}
          dataSource={data?.items ?? []}
          rowSelection={
            activeTab === 'UNSHELVED'
              ? {
                  selectedRowKeys,
                  onChange: (keys, rows) => {
                    setSelectedRowKeys(keys as string[]);
                    setSelectedArchives(rows);
                  },
                }
              : undefined
          }
          scroll={{ x: 1000 }}
          pagination={{
            current: data?.page ?? 1,
            pageSize: data?.pageSize ?? 20,
            total: data?.total ?? 0,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => {
              setParams((prev) => ({ ...prev, page, pageSize }));
              setSelectedRowKeys([]);
              setSelectedArchives([]);
            },
            showSizeChanger: true,
          }}
        />
      </Card>

      <ArchiveShelvingModal
        open={modalOpen}
        archives={modalArchives}
        loading={shelveMutation.isPending}
        onClose={() => {
          setModalOpen(false);
          setModalArchives([]);
        }}
        onSubmit={handleShelvingSubmit}
      />
    </Space>
  );
};

export default ArchiveShelvingPage;
