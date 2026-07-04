import { useMemo, useState } from 'react';
import { Button, Col, DatePicker, Form, Input, InputNumber, Row, Select, Space, Upload, message, Alert } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import type { RcFile, UploadFile } from 'antd/es/upload/interface';
import dayjs from 'dayjs';
import type { FormInstance } from 'antd';
import type {
  ArchivePayload,
  ArchivePrimaryCategory,
  ArchiveRetentionPeriod,
  ArchiveSecurityLevel,
  Archive,
} from '../../types/archive';
import { useCategoryList } from '../../services/categoryService';
import { useProjectList } from '../../services/projectService';
import StorageLocationCascader from '../storage/StorageLocationCascader';
import { usePublicSettings } from '../../services/settingsService';
import { fetchStorageAutoMatch } from '../../services/storageService';

type ArchiveFormValues = {
  title: string;
  primaryCategory: ArchivePrimaryCategory;
  companyCode?: string;
  projectId?: string | null;
  customProjectCode?: string;
  categoryId: string;
  orgUnitId?: string | null;
  securityLevel?: ArchiveSecurityLevel;
  retentionPeriod?: ArchiveRetentionPeriod;
  keywords?: string;
  summary?: string;
  storageLocation?: string;
  storageBoxId?: string | null;
  boxWidthX?: number;
  boxSpanY?: number;
  boxHeightZ?: number;
  fileType?: string;
  fileSize?: number;
  pageCount?: number;
  createdDate: dayjs.Dayjs;
  archiveDate?: dayjs.Dayjs;
  metadata?: string;
};

type ArchiveFormProps = {
  mode: 'create' | 'update';
  archiveId?: string;
  initialValues?: Partial<ArchiveFormValues>;
  loading?: boolean;
  onSubmit: (
    payload: ArchivePayload,
    attachment?: { file: File; versionLabel?: string },
  ) => Promise<void> | void;
};

const MAX_FILE_SIZE_MB = 50;

const securityOptions: { value: ArchiveSecurityLevel; label: string }[] = [
  { value: 'PUBLIC', label: '公开' },
  { value: 'INTERNAL', label: '内部' },
  { value: 'SECRET', label: '秘密' },
  { value: 'CONFIDENTIAL', label: '机密' },
];

const retentionOptions: { value: ArchiveRetentionPeriod; label: string }[] = [
  { value: 'PERMANENT', label: '永久' },
  { value: 'LONG_TERM', label: '长期' },
  { value: 'SHORT_TERM', label: '短期' },
];

const categoryOptionsAll: { value: ArchivePrimaryCategory; label: string }[] = [
  { value: 'PROJECT', label: '项目档案' },
  { value: 'CUSTOMER', label: '客户档案' },
  { value: 'ADMIN', label: '行政档案' },
  { value: 'HR', label: '人事档案' },
  { value: 'FINANCE', label: '财务档案' },
  { value: 'AUDIO_VISUAL', label: '声像档案' },
  { value: 'PHYSICAL', label: '实物档案' },
];

const toInitialFormValues = (archive?: Partial<Archive>): Partial<ArchiveFormValues> | undefined => {
  if (!archive) return undefined;
  return {
    title: archive.title,
    primaryCategory: archive.primaryCategory ?? 'PROJECT',
    companyCode: archive.companyCode ?? undefined,
    projectId: archive.projectId ?? archive.project?.id ?? null,
    customProjectCode: archive.projectCode ?? undefined,
    categoryId: archive.categoryId ?? archive.category?.id ?? '',
    orgUnitId: archive.orgUnitId ?? archive.orgUnit?.id ?? undefined,
    securityLevel: archive.securityLevel,
    retentionPeriod: archive.retentionPeriod,
    keywords: archive.keywords ?? undefined,
    summary: archive.summary ?? undefined,
    storageLocation: archive.storageLocation ?? undefined,
    storageBoxId: archive.storageBoxId ?? archive.storageBox?.id ?? null,
    boxWidthX: archive.storageBox?.widthX ?? 320,
    boxSpanY: archive.storageBox?.spanY ?? 240,
    boxHeightZ: archive.storageBox?.heightZ ?? 80,
    fileType: archive.fileType ?? undefined,
    fileSize: archive.fileSize ?? undefined,
    pageCount: archive.pageCount ?? 1,
    createdDate: dayjs(archive.createdDate),
    archiveDate: archive.archiveDate ? dayjs(archive.archiveDate) : undefined,
    metadata:
      typeof archive.metadata === 'string'
        ? archive.metadata
        : archive.metadata
          ? JSON.stringify(archive.metadata, null, 2)
          : undefined,
  };
};

const ArchiveForm = ({ mode, archiveId, initialValues, loading, onSubmit }: ArchiveFormProps) => {
  const [form] = Form.useForm<ArchiveFormValues>();
  const [matchHint, setMatchHint] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<RcFile | null>(null);
  const [versionLabel, setVersionLabel] = useState<string>();

  const { data: categoryData, isLoading: categoriesLoading } = useCategoryList({ page: 1, pageSize: 100 });
  const { data: projectData, isLoading: projectsLoading } = useProjectList({ page: 1, pageSize: 100 });
  const { data: publicSettings } = usePublicSettings();

  const projects = useMemo(() => projectData?.items ?? [], [projectData?.items]);
  const categories = useMemo(() => categoryData?.items ?? [], [categoryData?.items]);

  const primaryCategory = Form.useWatch('primaryCategory', form) ?? initialValues?.primaryCategory ?? 'PROJECT';
  const isUpdate = mode === 'update';

  const handleAutoMatch = async () => {
    const widthX = form.getFieldValue('boxWidthX');
    const spanY = form.getFieldValue('boxSpanY');
    const heightZ = form.getFieldValue('boxHeightZ');
    const pageCount = form.getFieldValue('pageCount') ?? 1;

    if (!widthX || !spanY || !heightZ) {
      message.warning('请先填写文件盒尺寸（X左右×Y前后×Z上下）');
      return;
    }

    try {
      const result = await fetchStorageAutoMatch({ widthX, spanY, heightZ, pageCount });
      if (result.recommendedBox) {
        form.setFieldValue('storageBoxId', result.recommendedBox.id);
        setMatchHint(`已匹配：${result.recommendedBox.locationPath}`);
        message.success('已自动匹配可用文件盒');
        return;
      }

      if (result.availableLayers.length > 0) {
        const layer = result.availableLayers[0];
        setMatchHint(
          `暂无同规格空盒，建议在 ${layer.locationPath} 新建文件盒（剩余 ${layer.capacity.remainingBoxSlots} 个盒位）`,
        );
        message.info('未找到可用文件盒，请先在库房配置中新建文件盒');
        return;
      }

      setMatchHint('未找到可放置该规格文件盒的层位，请调整尺寸或扩展库房配置');
      message.warning('自动匹配失败，请检查库房层位尺寸配置');
    } catch {
      message.error('自动匹配失败');
    }
  };

  const handleFileSelect = (file: RcFile) => {
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      message.error(`文件大小不能超过 ${MAX_FILE_SIZE_MB}MB`);
      return Upload.LIST_IGNORE;
    }
    setSelectedFile(file);
    const extension = file.name.includes('.') ? file.name.split('.').pop()?.toUpperCase() : undefined;
    form.setFieldsValue({
      fileType: extension,
      fileSize: file.size,
    });
    return false;
  };

  const uploadFileList: UploadFile[] = selectedFile
    ? [
        {
          uid: selectedFile.uid,
          name: selectedFile.name,
          status: 'done',
          size: selectedFile.size,
          originFileObj: selectedFile,
        },
      ]
    : [];

  const handleFinish = async (values: ArchiveFormValues) => {
    if (
      values.primaryCategory === 'PROJECT' &&
      !values.projectId &&
      !(values.customProjectCode && values.customProjectCode.trim().length > 0)
    ) {
      message.error('项目档案需要选择一个项目或填写项目编号');
      return;
    }

    const trimmedOrgUnitId = values.orgUnitId?.toString().trim();

    const payload: ArchivePayload = {
      title: values.title.trim(),
      primaryCategory: values.primaryCategory,
      companyCode: values.companyCode?.trim().toUpperCase(),
      projectId: values.projectId ?? null,
      customProjectCode: values.customProjectCode?.trim() || undefined,
      categoryId: values.categoryId,
      orgUnitId: trimmedOrgUnitId ? trimmedOrgUnitId : undefined,
      securityLevel: values.securityLevel,
      retentionPeriod: values.retentionPeriod,
      keywords: values.keywords?.trim() || undefined,
      summary: values.summary?.trim() || undefined,
      storageBoxId: values.storageBoxId ?? null,
      fileType: values.fileType?.trim() || undefined,
      fileSize: values.fileSize,
      pageCount: values.pageCount ?? 1,
      createdDate: values.createdDate.toISOString(),
      archiveDate: values.archiveDate?.toISOString(),
    };

    if (values.metadata && values.metadata.trim().length > 0) {
      const metadataText = values.metadata.trim();
      try {
        payload.metadata = JSON.parse(metadataText);
      } catch (error) {
        message.warning('扩展元数据不是有效 JSON，将按原文本保存');
        payload.metadata = metadataText;
      }
    }

    await onSubmit(
      payload,
      selectedFile
        ? { file: selectedFile, versionLabel: versionLabel?.trim() || undefined }
        : undefined,
    );
    setSelectedFile(null);
    setVersionLabel(undefined);
    form.resetFields(['projectId', 'customProjectCode']);
  };

  return (
    <Form<ArchiveFormValues>
      form={form as FormInstance<ArchiveFormValues>}
      layout="vertical"
      initialValues={{
        primaryCategory: 'PROJECT',
        companyCode: publicSettings?.archive.defaultCompanyCode ?? 'WH',
        createdDate: dayjs(),
        boxWidthX: 320,
        boxSpanY: 240,
        boxHeightZ: 80,
        pageCount: publicSettings?.archive.defaultPageCount ?? 1,
        ...initialValues,
      }}
      onFinish={handleFinish}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="title"
            label="档案题名"
            rules={[{ required: true, message: '请输入档案题名' }]}
          >
            <Input placeholder="请输入档案题名" maxLength={120} allowClear />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item
            name="primaryCategory"
            label="档案门类"
            rules={[{ required: true, message: '请选择档案门类' }]}
          >
            <Select options={categoryOptionsAll} disabled={isUpdate} />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item
            name="companyCode"
            label="公司代码"
            rules={[{ required: true, message: '请输入公司代码' }]}
          >
            <Input placeholder="如 WH" allowClear maxLength={10} disabled={isUpdate} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item name="projectId" label="所属项目">
            <Select
              allowClear
              showSearch
              placeholder={projectsLoading ? '加载中...' : '请选择项目'}
              optionFilterProp="label"
              loading={projectsLoading}
              disabled={primaryCategory !== 'PROJECT' || isUpdate}
              options={projects.map((project) => ({
                value: project.id,
                label: `${project.code}｜${project.name}`,
              }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="customProjectCode" label="项目编号（自定义）">
            <Input
              placeholder="当未绑定项目时填写，如 2025001"
              allowClear
              maxLength={32}
              disabled={primaryCategory !== 'PROJECT' || isUpdate}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="categoryId"
            label="档案分类"
            rules={[{ required: true, message: '请选择档案分类' }]}
          >
            <Select
              allowClear
              showSearch
              placeholder={categoriesLoading ? '加载中...' : '请选择分类'}
              optionFilterProp="label"
              loading={categoriesLoading}
              options={categories.map((cat) => ({
                value: cat.id,
                label: `${cat.code}｜${cat.name}`,
              }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="orgUnitId" label="归口部门">
            <Input placeholder="暂未提供机构列表，可输入归口部门 ID" allowClear />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item name="securityLevel" label="密级">
            <Select placeholder="请选择" allowClear options={securityOptions} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="retentionPeriod" label="保管期限">
            <Select placeholder="请选择" allowClear options={retentionOptions} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="storageBoxId" label="存放位置">
            <StorageLocationCascader />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={6}>
          <Form.Item name="boxWidthX" label="X 左右 (mm)" rules={[{ required: true, message: '必填' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item name="boxSpanY" label="Y 前后 (mm)" rules={[{ required: true, message: '必填' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item name="boxHeightZ" label="Z 上下 (mm)" rules={[{ required: true, message: '必填' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item label=" ">
            <Button block onClick={handleAutoMatch}>
              自动匹配上架
            </Button>
          </Form.Item>
        </Col>
      </Row>
      {matchHint ? (
        <Alert type="info" showIcon message={matchHint} style={{ marginBottom: 16 }} closable onClose={() => setMatchHint(null)} />
      ) : null}

      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item
            name="createdDate"
            label="形成日期"
            rules={[{ required: true, message: '请选择形成日期' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="archiveDate" label="归档日期">
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="pageCount" label="页数" rules={[{ required: true, message: '请输入页数' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} addonAfter="页" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="fileSize" label="文件大小 (字节)">
            <InputNumber style={{ width: '100%' }} min={0} precision={0} placeholder="例如 1048576" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item name="fileType" label="文件类型">
            <Input allowClear placeholder="如 PDF" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="keywords" label="关键词">
            <Input allowClear placeholder="多个关键词可用空格或逗号分隔" />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item name="summary" label="摘要">
        <Input.TextArea rows={3} allowClear placeholder="简要说明档案内容" />
      </Form.Item>

      <Form.Item label="附件上传">
        <Upload.Dragger
          beforeUpload={handleFileSelect}
          multiple={false}
          maxCount={1}
          fileList={uploadFileList}
          onRemove={() => {
            setSelectedFile(null);
            return true;
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽文件到此处上传</p>
          <p className="ant-upload-hint">
            支持 PDF、Word、Excel、图片等常见格式，单个文件不超过 {MAX_FILE_SIZE_MB}MB
            {isUpdate ? '；保存后将作为新版本追加' : '；创建档案时一并上传'}
          </p>
        </Upload.Dragger>
        <Input
          placeholder="版本号（可选，默认 v1）"
          value={versionLabel}
          onChange={(event) => setVersionLabel(event.target.value)}
          style={{ marginTop: 12 }}
          allowClear
        />
      </Form.Item>

      <Form.Item name="metadata" label="扩展元数据 (JSON 或文本)">
        <Input.TextArea
          rows={4}
          allowClear
          placeholder={'可粘贴 JSON，例如 {"phase":"初设"}'}
        />
      </Form.Item>

      <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button onClick={() => form.resetFields()} disabled={loading}>
          重置
        </Button>
        <Button type="primary" htmlType="submit" loading={loading}>
          {mode === 'create' ? '创建档案' : '保存更新'}
        </Button>
      </Space>
    </Form>
  );
};

export type { ArchiveFormValues };
export { toInitialFormValues };
export default ArchiveForm;
