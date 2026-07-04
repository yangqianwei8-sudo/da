import {
  Badge,
  Button,
  Card,
  Drawer,
  Input,
  Segmented,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  FilterOutlined,
  FolderOpenOutlined,
  InboxOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ArchiveFilterForm from '../../components/archives/ArchiveFilterForm';
import ArchiveTable from '../../components/archives/ArchiveTable';
import ArchiveFormDrawer from '../../components/archives/ArchiveFormDrawer';
import { primaryCategoryLabelMap } from '../../constants/archiveLabels';
import {
  useArchiveList,
  useCreateArchive,
  useDeleteArchive,
  useUpdateArchive,
  uploadArchiveVersion,
} from '../../services/archiveService';
import type { Archive, ArchivePayload, ArchiveQueryParams } from '../../types/archive';
import { useAuthStore } from '../../store/authStore';

type QuickFilter = 'all' | 'unshelved' | 'recent30';

const DEFAULT_PARAMS: ArchiveQueryParams = { page: 1, pageSize: 20 };

const ArchiveListPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useState<ArchiveQueryParams>(DEFAULT_PARAMS);
  const [searchText, setSearchText] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const filterPreset = useMemo(() => searchParams.get('filter'), [searchParams]);

  const { data, isLoading, isFetching, refetch } = useArchiveList(params);
  const user = useAuthStore((state) => state.user);
  const canManage = user?.roles.some((role) => role === 'ADMIN' || role === 'ARCHIVE_MANAGER');

  const createMutation = useCreateArchive();
  const updateMutation = useUpdateArchive();
  const deleteMutation = useDeleteArchive();

  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    mode: 'create' | 'update';
    current?: Archive;
  }>({ open: false, mode: 'create' });

  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    if (filterPreset === 'recent30') {
      setQuickFilter('recent30');
      const archiveToDate = dayjs().endOf('day').toISOString();
      const archiveFromDate = dayjs().subtract(29, 'day').startOf('day').toISOString();
      setParams((prev) => ({ ...prev, archiveFromDate, archiveToDate, page: 1 }));

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('filter');
      setSearchParams(nextParams, { replace: true });
    }
  }, [filterPreset, searchParams, setSearchParams]);

  const advancedFilterCount = useMemo(() => {
    let count = 0;
    if (params.primaryCategory) count += 1;
    if (params.categoryId) count += 1;
    if (params.projectId) count += 1;
    if (params.projectCode) count += 1;
    if (params.companyCode) count += 1;
    if (params.securityLevel) count += 1;
    if (params.retentionPeriod) count += 1;
    if (params.storageRoomId || params.storageCabinetId || params.storageLayerId || params.storageBoxId) {
      count += 1;
    }
    if (params.fromDate || params.toDate) count += 1;
    return count;
  }, [params]);

  const activeTags = useMemo(() => {
    const tags: Array<{ key: string; label: string }> = [];
    if (params.search) tags.push({ key: 'search', label: `搜索：${params.search}` });
    if (quickFilter === 'unshelved' || params.shelvingStatus === 'UNSHELVED') {
      tags.push({ key: 'unshelved', label: '待上架' });
    }
    if (quickFilter === 'recent30' || params.archiveFromDate) {
      tags.push({ key: 'recent30', label: '近30天归档' });
    }
    if (params.primaryCategory) {
      tags.push({
        key: 'primaryCategory',
        label: `门类：${primaryCategoryLabelMap[params.primaryCategory]}`,
      });
    }
    if (params.securityLevel) tags.push({ key: 'securityLevel', label: `密级：${params.securityLevel}` });
    if (params.fromDate && params.toDate) {
      tags.push({ key: 'dateRange', label: '已设形成日期范围' });
    }
    return tags;
  }, [params, quickFilter]);

  const handleSearch = () => {
    setParams((prev) => ({
      ...prev,
      search: searchText.trim() || undefined,
      page: 1,
    }));
  };

  const handleQuickFilter = (value: QuickFilter) => {
    setQuickFilter(value);
    if (value === 'all') {
      setParams((prev) => ({
        page: 1,
        pageSize: prev.pageSize ?? 20,
        search: searchText.trim() || undefined,
      }));
      return;
    }
    if (value === 'unshelved') {
      setParams((prev) => ({
        ...prev,
        page: 1,
        search: searchText.trim() || undefined,
        shelvingStatus: 'UNSHELVED',
        archiveFromDate: undefined,
        archiveToDate: undefined,
      }));
      return;
    }
    setParams((prev) => ({
      ...prev,
      page: 1,
      search: searchText.trim() || undefined,
      shelvingStatus: undefined,
      archiveFromDate: dayjs().subtract(29, 'day').startOf('day').toISOString(),
      archiveToDate: dayjs().endOf('day').toISOString(),
    }));
  };

  const handleAdvancedFilter = (values: ArchiveQueryParams) => {
    setParams((prev) => ({
      ...prev,
      ...values,
      search: searchText.trim() || undefined,
      page: 1,
    }));
    setFilterDrawerOpen(false);
  };

  const handleResetFilters = () => {
    setSearchText('');
    setQuickFilter('all');
    setParams(DEFAULT_PARAMS);
    refetch();
  };

  const clearTag = (key: string) => {
    if (key === 'search') {
      setSearchText('');
      setParams((prev) => ({ ...prev, search: undefined, page: 1 }));
      return;
    }
    if (key === 'unshelved') {
      setQuickFilter('all');
      setParams((prev) => ({ ...prev, shelvingStatus: undefined, page: 1 }));
      return;
    }
    if (key === 'recent30') {
      setQuickFilter('all');
      setParams((prev) => ({
        ...prev,
        archiveFromDate: undefined,
        archiveToDate: undefined,
        page: 1,
      }));
    }
  };

  const handleChangePage = (page: number, pageSize: number) => {
    setParams((prev) => ({ ...prev, page, pageSize }));
  };

  const handleOpenCreate = () => {
    setDrawerState({ open: true, mode: 'create', current: undefined });
  };

  const handleOpenEdit = (archive: Archive) => {
    setDrawerState({ open: true, mode: 'update', current: archive });
  };

  const handleCloseDrawer = () => {
    setDrawerState({ open: false, mode: 'create', current: undefined });
  };

  const handleSubmitDrawer = async (
    payload: ArchivePayload,
    attachment?: { file: File; versionLabel?: string },
  ) => {
    try {
      if (drawerState.mode === 'create') {
        const archive = await createMutation.mutateAsync(payload);
        if (attachment?.file) {
          try {
            await uploadArchiveVersion(archive.id, attachment);
            messageApi.success('档案创建成功，附件已上传');
          } catch {
            messageApi.warning('档案已创建，但附件上传失败，请在详情页重新上传');
          }
        } else {
          messageApi.success('档案创建成功');
        }
      } else if (drawerState.mode === 'update' && drawerState.current) {
        await updateMutation.mutateAsync({ id: drawerState.current.id, payload });
        if (attachment?.file) {
          try {
            await uploadArchiveVersion(drawerState.current.id, attachment);
            messageApi.success('档案更新成功，附件已上传');
          } catch {
            messageApi.warning('档案信息已保存，但附件上传失败，请在详情页重新上传');
          }
        } else {
          messageApi.success('档案更新成功');
        }
      }
      handleCloseDrawer();
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
    }
  };

  const handleDeleteArchive = async (archive: Archive) => {
    try {
      await deleteMutation.mutateAsync(archive.id);
      messageApi.success('档案已删除');
      if (drawerState.current?.id === archive.id) {
        handleCloseDrawer();
      }
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '删除失败，请稍后再试');
    }
  };

  const deletingId =
    deleteMutation.isPending && typeof deleteMutation.variables === 'string'
      ? deleteMutation.variables
      : null;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}

      <Card styles={{ body: { paddingBottom: 16 } }}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <Space direction="vertical" size={4}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                <FolderOpenOutlined style={{ marginRight: 8 }} />
                档案目录
              </Typography.Title>
              <Typography.Text type="secondary">
                检索、浏览与管理全部档案；点击行可快速进入详情。
              </Typography.Text>
            </Space>
            <Space wrap>
              <Typography.Text type="secondary">
                共 <Typography.Text strong>{data?.total ?? 0}</Typography.Text> 份档案
              </Typography.Text>
              {canManage ? (
                <>
                  <Button icon={<InboxOutlined />} onClick={() => navigate('/archives/shelving')}>
                    档案上架
                  </Button>
                  <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreate}>
                    新建档案
                  </Button>
                </>
              ) : null}
            </Space>
          </div>

          <Space wrap style={{ width: '100%' }}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索档号、题名、关键词…"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 320, maxWidth: '100%' }}
            />
            <Button type="primary" onClick={handleSearch}>
              搜索
            </Button>
            <Segmented<QuickFilter>
              value={quickFilter}
              onChange={handleQuickFilter}
              options={[
                { label: '全部', value: 'all' },
                { label: '待上架', value: 'unshelved' },
                { label: '近30天', value: 'recent30' },
              ]}
            />
            <Badge count={advancedFilterCount} size="small" offset={[-4, 0]}>
              <Button icon={<FilterOutlined />} onClick={() => setFilterDrawerOpen(true)}>
                高级筛选
              </Button>
            </Badge>
            <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isFetching}>
              刷新
            </Button>
          </Space>

          {activeTags.length > 0 ? (
            <Space wrap size={[8, 8]}>
              <Typography.Text type="secondary">当前筛选：</Typography.Text>
              {activeTags.map((tag) => (
                <Tag key={tag.key} closable onClose={() => clearTag(tag.key)}>
                  {tag.label}
                </Tag>
              ))}
              <Button type="link" size="small" onClick={handleResetFilters} style={{ paddingInline: 0 }}>
                清空全部
              </Button>
            </Space>
          ) : null}
        </Space>
      </Card>

      <Card styles={{ body: { paddingTop: 8 } }}>
        <ArchiveTable
          data={data}
          loading={isLoading || isFetching}
          onChangePage={handleChangePage}
          allowManage={canManage}
          onEdit={canManage ? handleOpenEdit : undefined}
          onDelete={canManage ? handleDeleteArchive : undefined}
          onShelve={canManage ? () => navigate('/archives/shelving') : undefined}
          deletingId={deletingId}
        />
      </Card>

      <Drawer
        title="高级筛选"
        width={520}
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        destroyOnClose
      >
        <ArchiveFilterForm
          initialValues={params}
          onSubmit={handleAdvancedFilter}
          onReset={() => {
            handleResetFilters();
            setFilterDrawerOpen(false);
          }}
          layout="drawer"
        />
      </Drawer>

      {canManage ? (
        <ArchiveFormDrawer
          open={drawerState.open}
          mode={drawerState.mode}
          archive={drawerState.current}
          loading={createMutation.isPending || updateMutation.isPending}
          onClose={handleCloseDrawer}
          onSubmit={handleSubmitDrawer}
        />
      ) : null}
    </Space>
  );
};

export default ArchiveListPage;
