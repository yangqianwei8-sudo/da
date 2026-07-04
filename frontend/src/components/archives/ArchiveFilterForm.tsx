import { Button, Cascader, Col, DatePicker, Form, Input, Row, Select, Space } from 'antd';
import type { FormInstance } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo } from 'react';
import type { ArchiveQueryParams } from '../../types/archive';
import { primaryCategoryOptions } from '../../constants/archiveLabels';
import { useCategoryList } from '../../services/categoryService';
import { useProjectList } from '../../services/projectService';
import { useStorageCascaderOptions } from '../../services/storageService';

const { RangePicker } = DatePicker;

type FilterFormValues = ArchiveQueryParams & {
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  storagePath?: string[];
};

type ArchiveFilterFormProps = {
  initialValues?: ArchiveQueryParams;
  onSubmit: (values: ArchiveQueryParams) => void;
  onReset: () => void;
  layout?: 'inline' | 'drawer';
};

const ArchiveFilterForm = ({
  initialValues,
  onSubmit,
  onReset,
  layout = 'drawer',
}: ArchiveFilterFormProps) => {
  const [form] = Form.useForm<FilterFormValues>();

  const { data: categoryData, isLoading: categoriesLoading } = useCategoryList({ page: 1, pageSize: 100 });
  const { data: projectData, isLoading: projectsLoading } = useProjectList({ page: 1, pageSize: 100 });
  const { data: storageOptions = [], isLoading: storageLoading } = useStorageCascaderOptions();

  const categoryOptions = useMemo(
    () =>
      (categoryData?.items ?? []).map((category) => ({
        value: category.id,
        label: `${category.code}｜${category.name}`,
      })),
    [categoryData?.items],
  );

  const projectOptions = useMemo(
    () =>
      (projectData?.items ?? []).map((project) => ({
        value: project.id,
        label: `${project.code}｜${project.name}`,
      })),
    [projectData?.items],
  );

  useEffect(() => {
    if (!initialValues) {
      return;
    }
    form.setFieldsValue({
      ...initialValues,
      dateRange:
        initialValues.fromDate && initialValues.toDate
          ? [dayjs(initialValues.fromDate), dayjs(initialValues.toDate)]
          : undefined,
    });
  }, [form, initialValues]);

  const handleFinish = (values: FilterFormValues) => {
    const { dateRange, companyCode, storagePath, ...rest } = values;
    const storageFilters: Pick<
      ArchiveQueryParams,
      'storageRoomId' | 'storageCabinetId' | 'storageLayerId' | 'storageBoxId'
    > = {};

    if (storagePath?.length === 1) {
      storageFilters.storageRoomId = String(storagePath[0]);
    } else if (storagePath?.length === 2) {
      storageFilters.storageCabinetId = String(storagePath[1]);
    } else if (storagePath?.length === 3) {
      storageFilters.storageLayerId = String(storagePath[2]);
    } else if (storagePath?.length === 4) {
      storageFilters.storageBoxId = String(storagePath[3]);
    }

    onSubmit({
      ...rest,
      ...storageFilters,
      companyCode: companyCode?.toUpperCase(),
      fromDate: dateRange ? dateRange[0].startOf('day').toISOString() : undefined,
      toDate: dateRange ? dateRange[1].endOf('day').toISOString() : undefined,
      page: 1,
    });
  };

  const handleReset = () => {
    form.resetFields();
    onReset();
  };

  const colSpan = layout === 'drawer' ? { xs: 24, md: 12 } : { xs: 24, md: 8, lg: 6 };

  return (
    <Form<FilterFormValues>
      form={form as FormInstance<FilterFormValues>}
      layout="vertical"
      onFinish={handleFinish}
    >
      <Row gutter={16}>
        <Col {...colSpan}>
          <Form.Item name="primaryCategory" label="档案门类">
            <Select placeholder="全部" allowClear options={primaryCategoryOptions} />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="categoryId" label="档案分类">
            <Select
              placeholder={categoriesLoading ? '加载中...' : '请选择分类'}
              allowClear
              showSearch
              optionFilterProp="label"
              loading={categoriesLoading}
              options={categoryOptions}
            />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="projectId" label="所属项目">
            <Select
              placeholder={projectsLoading ? '加载中...' : '请选择项目'}
              allowClear
              showSearch
              optionFilterProp="label"
              loading={projectsLoading}
              options={projectOptions}
            />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="projectCode" label="项目编号">
            <Input placeholder="如 2025001" allowClear maxLength={20} />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="companyCode" label="公司代码">
            <Input placeholder="如 WH" allowClear maxLength={10} />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="securityLevel" label="密级">
            <Select
              placeholder="全部"
              allowClear
              options={[
                { value: 'PUBLIC', label: '公开' },
                { value: 'INTERNAL', label: '内部' },
                { value: 'SECRET', label: '秘密' },
                { value: 'CONFIDENTIAL', label: '机密' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="retentionPeriod" label="保管期限">
            <Select
              placeholder="全部"
              allowClear
              options={[
                { value: 'PERMANENT', label: '永久' },
                { value: 'LONG_TERM', label: '长期' },
                { value: 'SHORT_TERM', label: '短期' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col {...colSpan}>
          <Form.Item name="storagePath" label="存放位置">
            <Cascader
              allowClear
              changeOnSelect
              showSearch
              placeholder={storageLoading ? '加载中...' : '档案室 / 柜架 / 层 / 盒'}
              options={storageOptions}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={layout === 'drawer' ? 24 : 16} lg={layout === 'drawer' ? 24 : 8}>
          <Form.Item name="dateRange" label="形成日期">
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>
      <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
        <Button onClick={handleReset}>清空条件</Button>
        <Button type="primary" htmlType="submit">
          应用筛选
        </Button>
      </Space>
    </Form>
  );
};

export default ArchiveFilterForm;
