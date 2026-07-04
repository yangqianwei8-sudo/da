import { useEffect } from 'react';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Typography,
  message,
} from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useSystemSettings, useUpdateSystemSettings } from '../../services/settingsService';
import type { SystemSettingItem } from '../../services/settingsService';

const groupTitles: Record<string, string> = {
  basic: '基本设置',
  archive: '档案规则',
  storage: '库房默认',
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) {
      return data.message;
    }
  }
  return fallback;
};

const renderSettingField = (item: SystemSettingItem) => {
  if (item.key === 'archive.defaultPageCount' || item.key === 'storage.defaultBoxCapacity') {
    return (
      <Form.Item key={item.key} name={item.key} label={item.label} rules={[{ required: true, message: '必填' }]}>
        <InputNumber min={1} precision={0} style={{ width: '100%' }} />
      </Form.Item>
    );
  }

  if (item.group === 'storage') {
    return (
      <Form.Item key={item.key} name={item.key} label={item.label} rules={[{ required: true, message: '必填' }]}>
        <InputNumber min={1} precision={0} style={{ width: '100%' }} addonAfter="mm" />
      </Form.Item>
    );
  }

  return (
    <Form.Item key={item.key} name={item.key} label={item.label} rules={[{ required: true, message: '必填' }]}>
      <Input maxLength={100} />
    </Form.Item>
  );
};

const SettingsPage = () => {
  const [form] = Form.useForm<Record<string, string | number>>();
  const { data, isLoading } = useSystemSettings();
  const updateMutation = useUpdateSystemSettings();

  useEffect(() => {
    if (!data) {
      return;
    }
    const values: Record<string, string | number> = {};
    for (const group of Object.values(data.grouped)) {
      for (const item of group) {
        values[item.key] =
          item.key === 'archive.defaultPageCount' || item.key === 'storage.defaultBoxCapacity'
            ? Number(item.value)
            : item.group === 'storage'
              ? Number(item.value)
              : item.value;
      }
    }
    form.setFieldsValue(values);
  }, [data, form]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const settings = Object.fromEntries(
        Object.entries(values).map(([key, value]) => [key, String(value)]),
      );
      await updateMutation.mutateAsync(settings);
      message.success('系统设置已保存');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        message.error(getApiErrorMessage(error, '保存失败，请稍后再试'));
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card>
        <Space direction="vertical" size={8}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            <SettingOutlined style={{ marginRight: 8 }} />
            系统设置
          </Typography.Title>
          <Typography.Text type="secondary">
            配置系统名称、档案编号规则默认值及库房默认尺寸，保存后立即生效。
          </Typography.Text>
        </Space>
      </Card>

      <Form form={form} layout="vertical" onFinish={handleSave}>
        {(['basic', 'archive', 'storage'] as const).map((groupKey) => (
          <Card key={groupKey} title={groupTitles[groupKey]} loading={isLoading} style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              {(data?.grouped[groupKey] ?? []).map((item) => (
                <Col key={item.key} xs={24} md={12} lg={8}>
                  {renderSettingField(item)}
                </Col>
              ))}
            </Row>
          </Card>
        ))}

        <Card title="运行环境" loading={isLoading}>
          <Descriptions column={{ xs: 1, sm: 2, md: 3 }}>
            <Descriptions.Item label="API 版本">{data?.runtime.apiVersion ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="附件大小上限">{data?.runtime.uploadMaxSizeMb ?? '-'} MB</Descriptions.Item>
            <Descriptions.Item label="文件存储">{data?.runtime.fileStorageDriver ?? '-'}</Descriptions.Item>
          </Descriptions>
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
            附件大小上限由服务器环境变量控制，修改后需重启后端服务。
          </Typography.Text>
        </Card>

        <Space style={{ marginTop: 16 }}>
          <Button type="primary" htmlType="submit" loading={updateMutation.isPending}>
            保存设置
          </Button>
          <Button onClick={() => form.resetFields()} disabled={updateMutation.isPending}>
            重置
          </Button>
        </Space>
      </Form>
    </Space>
  );
};

export default SettingsPage;
