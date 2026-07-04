import {
  Descriptions,
  Card,
  Tag,
  Space,
  Typography,
  Divider,
  Alert,
  Button,
  List,
  Badge,
  message,
  Popconfirm,
  Upload,
  Tooltip,
  Table,
  Input,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { RcFile, UploadFile } from 'antd/es/upload/interface';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import { useArchiveDetail, useArchiveVersions, useUploadArchiveVersion } from '../../services/archiveService';
import { useMemo, useState } from 'react';
import BorrowRequestModal from '../../components/borrows/BorrowRequestModal';
import { submitBorrowRequest, markBorrowReturned, cancelBorrowRequest } from '../../services/borrowService';
import { useAuthStore } from '../../store/authStore';
import type { BorrowRecord, BorrowRequestPayload } from '../../types/borrow';
import type {
  ArchivePrimaryCategory,
  ArchiveRetentionPeriod,
  ArchiveSecurityLevel,
  ArchiveVersion,
} from '../../types/archive';

const primaryCategoryLabelMap: Record<ArchivePrimaryCategory, string> = {
  PROJECT: '项目档案',
  CUSTOMER: '客户档案',
  ADMIN: '行政档案',
  HR: '人事档案',
  FINANCE: '财务档案',
  AUDIO_VISUAL: '声像档案',
  PHYSICAL: '实物档案',
};

const primaryCategoryColorMap: Record<ArchivePrimaryCategory, string> = {
  PROJECT: 'processing',
  CUSTOMER: 'cyan',
  ADMIN: 'geekblue',
  HR: 'purple',
  FINANCE: 'volcano',
  AUDIO_VISUAL: 'gold',
  PHYSICAL: 'magenta',
};

const securityLabelMap: Record<ArchiveSecurityLevel, string> = {
  PUBLIC: '公开',
  INTERNAL: '内部',
  SECRET: '秘密',
  CONFIDENTIAL: '机密',
};

const securityColorMap: Record<ArchiveSecurityLevel, string> = {
  PUBLIC: 'green',
  INTERNAL: 'blue',
  SECRET: 'orange',
  CONFIDENTIAL: 'red',
};

const retentionLabelMap: Record<ArchiveRetentionPeriod, string> = {
  PERMANENT: '永久',
  LONG_TERM: '长期',
  SHORT_TERM: '短期',
};

const ArchiveDetailPage = () => {
  const { id = '' } = useParams();
  const { data, isLoading, isError, refetch } = useArchiveDetail(id);
  const { data: versions, isLoading: versionsLoading } = useArchiveVersions(id ?? '');
  const user = useAuthStore((state) => state.user);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [messageApi, contextHolder] = message.useMessage();
  const uploadMutation = useUploadArchiveVersion(id ?? '');
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<RcFile | null>(null);
  const [versionLabel, setVersionLabel] = useState<string>();

  const keywords = useMemo(
    () => data?.keywords?.split(/[,;；、\s]+/).filter(Boolean) ?? [],
    [data?.keywords],
  );

  const parsedMetadata = useMemo(() => {
    if (!data?.metadata) return undefined;
    if (typeof data.metadata === 'string') {
      try {
        return JSON.parse(data.metadata);
      } catch {
        return data.metadata;
      }
    }
    return data.metadata;
  }, [data?.metadata]);

  const borrowRecords = useMemo(() => data?.borrowRecords ?? [], [data?.borrowRecords]);

  if (isError) {
    return <Alert type="error" message="加载档案详情失败，请稍后再试。" />;
  }

  const handleSubmitBorrow = async (payload: Omit<BorrowRequestPayload, 'archiveId'>) => {
    if (!data) return;
    setSubmitting(true);
    try {
      await submitBorrowRequest({ ...payload, archiveId: data.id });
      messageApi.success('借阅申请已提交，等待审批');
      setModalOpen(false);
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '提交失败，请稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReturned = async (record: BorrowRecord) => {
    setProcessingId(record.id);
    try {
      await markBorrowReturned(record.id, {});
      messageApi.success('已标记为归还');
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (record: BorrowRecord) => {
    setProcessingId(record.id);
    try {
      await cancelBorrowRequest(record.id);
      messageApi.success('已撤回借阅申请');
      await refetch();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '操作失败，请稍后再试');
    } finally {
      setProcessingId(null);
    }
  };

  const renderBorrowActions = (record: BorrowRecord) => {
    if (!user) return null;
    if (record.status === 'PENDING' && record.borrowerId === user.id) {
      return (
        <Button
          size="small"
          danger
          loading={processingId === record.id}
          onClick={() => handleCancelRequest(record)}
        >
          撤回申请
        </Button>
      );
    }
    if (
      ['BORROWED', 'APPROVED', 'OVERDUE'].includes(record.status) &&
      (record.borrowerId === user.id || user.roles.some((role) => role === 'ADMIN' || role === 'ARCHIVE_MANAGER'))
    ) {
      return (
        <Popconfirm
          title="确认归还"
          description="确认已完成档案归还？"
          onConfirm={() => handleMarkReturned(record)}
          okButtonProps={{ loading: processingId === record.id }}
        >
          <Button size="small" type="primary">
            标记归还
          </Button>
        </Popconfirm>
      );
    }
    return null;
  };

  const statusLabels: Record<BorrowRecord['status'], string> = {
    PENDING: '待审批',
    APPROVED: '已批准',
    BORROWED: '在借',
    OVERDUE: '逾期',
    RETURNED: '已归还',
    REJECTED: '已驳回',
    CANCELLED: '已撤销',
  };

  const statusColors: Record<BorrowRecord['status'], 'success' | 'processing' | 'default' | 'warning' | 'error'> = {
    PENDING: 'processing',
    APPROVED: 'success',
    BORROWED: 'warning',
    OVERDUE: 'error',
    RETURNED: 'default',
    REJECTED: 'error',
    CANCELLED: 'default',
  };

  const isArchiveManager = user?.roles.some((role) => role === 'ADMIN' || role === 'ARCHIVE_MANAGER');

  const handleUpload = async () => {
    if (!selectedFile || !id) {
      messageApi.error('请先选择文件');
      return;
    }
    setUploading(true);
    try {
      await uploadMutation.mutateAsync({
        file: selectedFile,
        versionLabel,
      });
      messageApi.success('版本上传成功');
      setSelectedFile(null);
      setVersionLabel(undefined);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '上传失败，请稍后再试');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (file: RcFile) => {
    const maxSizeMb = 50;
    if (file.size > maxSizeMb * 1024 * 1024) {
      messageApi.error(`文件大小不能超过 ${maxSizeMb}MB`);
      return Upload.LIST_IGNORE;
    }
    setSelectedFile(file);
    return false;
  };

  const uploadFileList: UploadFile[] = selectedFile
    ? [
        {
          uid: selectedFile.uid,
          name: selectedFile.name,
          status: 'done',
          originFileObj: selectedFile,
        },
      ]
    : [];

  const versionColumns: ColumnsType<ArchiveVersion> = [
    {
      title: '版本号',
      dataIndex: 'versionLabel',
      width: 120,
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      ellipsis: true,
    },
    {
      title: '大小',
      dataIndex: 'fileSize',
      render: (value: number) => `${(value / (1024 * 1024)).toFixed(2)} MB`,
      width: 140,
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      render: (value: string) => new Date(value).toLocaleString(),
      width: 200,
    },
    {
      title: '操作',
      key: 'actions',
      render: (_value: unknown, _record) => (
        <Space>
          <Tooltip title="下载（开发中）">
            <Button size="small" icon={<DownloadOutlined />} disabled>
              下载
            </Button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {contextHolder}
      <BorrowRequestModal
        open={modalOpen}
        onSubmit={handleSubmitBorrow}
        onCancel={() => setModalOpen(false)}
        submitting={submitting}
      />
      <Card title="档案信息" loading={isLoading}>
        <Descriptions column={1} bordered>
          <Descriptions.Item label="档案编号">{data?.archiveNo}</Descriptions.Item>
          <Descriptions.Item label="档案门类">
            {data ? (
              <Tag color={primaryCategoryColorMap[data.primaryCategory]}>
                {primaryCategoryLabelMap[data.primaryCategory]}
              </Tag>
            ) : (
              '-'
            )}
          </Descriptions.Item>
          <Descriptions.Item label="档案题名">
            <Typography.Text strong>{data?.title}</Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label="公司代码">{data?.companyCode ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="项目编号">{data?.projectCode ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="所属项目">
            {data?.project ? `${data.project.code}｜${data.project.name}` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="档案序列号">
            {typeof data?.sequenceNumber === 'number'
              ? data.sequenceNumber.toString().padStart(3, '0')
              : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="档案分类">
            {data?.category ? `${data.category.code}｜${data.category.name}` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="归口单位">
            {data?.orgUnit ? `${data.orgUnit.code}｜${data.orgUnit.name}` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="密级">
            {data ? (
              <Tag color={securityColorMap[data.securityLevel]}>
                {securityLabelMap[data.securityLevel]}
              </Tag>
            ) : (
              '-'
            )}
          </Descriptions.Item>
          <Descriptions.Item label="保管期限">
            {data ? retentionLabelMap[data.retentionPeriod] : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="形成日期">
            {data ? new Date(data.createdDate).toLocaleString() : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="归档日期">
            {data ? new Date(data.archiveDate).toLocaleString() : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="存放位置">{data?.storageLocation ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="页数">{data?.pageCount ?? '-'} 页</Descriptions.Item>
          <Descriptions.Item label="关键字">
            <Space wrap>
              {keywords.length > 0
                ? keywords.map((keyword) => (
                    <Tag key={keyword} color="geekblue">
                      {keyword}
                    </Tag>
                  ))
                : '-'}
            </Space>
          </Descriptions.Item>
          {parsedMetadata ? (
            <Descriptions.Item label="扩展元数据">
              <Typography.Text style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {typeof parsedMetadata === 'string'
                  ? parsedMetadata
                  : JSON.stringify(parsedMetadata, null, 2)}
              </Typography.Text>
            </Descriptions.Item>
          ) : null}
        </Descriptions>
      </Card>

      <Card title="摘要与备注" loading={isLoading}>
        <Typography.Paragraph>{data?.summary ?? '暂无摘要信息。'}</Typography.Paragraph>
        <Divider />
        <Typography.Text type="secondary">
          创建人：{data?.createdBy ?? '-'} ｜ 更新人：{data?.updatedBy ?? '-'}
        </Typography.Text>
        {user ? (
          <div style={{ marginTop: 16 }}>
            <Button type="primary" onClick={() => setModalOpen(true)}>
              发起借阅申请
            </Button>
          </div>
        ) : null}
      </Card>

      <Card
        title="附件版本"
        loading={isLoading || versionsLoading}
        extra={
          isArchiveManager ? (
            <Space>
              <Upload
                beforeUpload={handleFileSelect}
                multiple={false}
                maxCount={1}
                fileList={uploadFileList}
                onRemove={() => {
                  setSelectedFile(null);
                  return true;
                }}
              >
                <Button icon={<UploadOutlined />}>选择文件</Button>
              </Upload>
              <Input
                placeholder="版本号（可选）"
                value={versionLabel}
                onChange={(event) => setVersionLabel(event.target.value)}
                style={{ width: 160 }}
              />
              <Button
                type="primary"
                onClick={handleUpload}
                disabled={!selectedFile}
                loading={uploading || uploadMutation.isPending}
              >
                上传新版本
              </Button>
            </Space>
          ) : null
        }
      >
        <Table<ArchiveVersion>
          rowKey="id"
          columns={versionColumns}
          dataSource={versions ?? data?.versions ?? []}
          pagination={false}
          locale={{ emptyText: '暂无附件版本' }}
        />
      </Card>

      <Card title={`借阅记录 (${borrowRecords.length})`} loading={isLoading}>
        <List
          dataSource={borrowRecords}
          locale={{ emptyText: '暂无借阅记录' }}
          renderItem={(record) => (
            <List.Item
              actions={
                (() => {
                  const action = renderBorrowActions(record);
                  return action ? [action] : [];
                })()
              }
            >
              <List.Item.Meta
                title={
                  <Space size="small">
                    <Typography.Text strong>{record.borrowerName}</Typography.Text>
                    <Badge status={statusColors[record.status]} text={statusLabels[record.status] ?? record.status} />
                  </Space>
                }
                description={
                  <Space direction="vertical" size={4}>
                    <Typography.Text type="secondary">
                      借阅方式：{record.borrowMethod}
                    </Typography.Text>
                    {record.purpose ? (
                      <Typography.Text type="secondary">用途：{record.purpose}</Typography.Text>
                    ) : null}
                    <Typography.Text type="secondary">
                      申请时间：{new Date(record.createdAt).toLocaleString()}
                    </Typography.Text>
                    {record.plannedReturn ? (
                      <Typography.Text type="secondary">
                        计划归还：{new Date(record.plannedReturn).toLocaleString()}
                      </Typography.Text>
                    ) : null}
                    {record.actualReturn ? (
                      <Typography.Text type="secondary">
                        实际归还：{new Date(record.actualReturn).toLocaleString()}
                      </Typography.Text>
                    ) : null}
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </Space>
  );
};

export default ArchiveDetailPage;

