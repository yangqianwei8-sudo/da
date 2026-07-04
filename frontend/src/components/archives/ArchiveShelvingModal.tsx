import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Modal, Space, Typography, message } from 'antd';
import axios from 'axios';
import StorageLocationCascader from '../storage/StorageLocationCascader';
import { fetchStorageAutoMatch } from '../../services/storageService';
import type { Archive } from '../../types/archive';

type ArchiveShelvingModalProps = {
  open: boolean;
  archives: Archive[];
  loading?: boolean;
  onClose: () => void;
  onSubmit: (storageBoxId: string) => Promise<void>;
};

type ShelvingFormValues = {
  storageBoxId?: string | null;
};

/** 自动匹配时使用标准 A4 档案盒尺寸，无需用户填写 */
const DEFAULT_BOX = { widthX: 320, spanY: 240, heightZ: 80 };

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Array<{ message?: string }> }
      | undefined;
    if (data?.errors?.length) {
      return data.errors.map((item) => item.message).filter(Boolean).join('；') || data.message || fallback;
    }
    if (data?.message) {
      return data.message;
    }
  }
  return fallback;
};

const ArchiveShelvingModal = ({ open, archives, loading, onClose, onSubmit }: ArchiveShelvingModalProps) => {
  const [form] = Form.useForm<ShelvingFormValues>();
  const [matchHint, setMatchHint] = useState<string | null>(null);
  const [matching, setMatching] = useState(false);

  const totalPages = useMemo(
    () => archives.reduce((sum, archive) => sum + (archive.pageCount ?? 1), 0),
    [archives],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    form.resetFields();
    setMatchHint(null);
  }, [form, open]);

  const handleAutoMatch = async () => {
    setMatching(true);
    try {
      const result = await fetchStorageAutoMatch({
        ...DEFAULT_BOX,
        pageCount: totalPages,
      });
      if (result.recommendedBox) {
        form.setFieldValue('storageBoxId', result.recommendedBox.id);
        setMatchHint(`已匹配：${result.recommendedBox.locationPath}`);
        message.success('已自动匹配可用文件盒');
        return;
      }

      if (result.availableLayers.length > 0) {
        const layer = result.availableLayers[0];
        setMatchHint(
          `暂无可用文件盒，建议在 ${layer.locationPath} 新建文件盒（剩余 ${layer.capacity.remainingBoxSlots} 个盒位）`,
        );
        message.info('未找到可用文件盒，请手动选择或先在库房配置中新建');
        return;
      }

      setMatchHint('未找到可放置的文件盒，请手动选择存放位置');
      message.warning('自动匹配失败，请手动选择文件盒');
    } catch {
      message.error('自动匹配失败');
    } finally {
      setMatching(false);
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (!values.storageBoxId) {
        message.warning('请选择存放位置');
        return;
      }
      await onSubmit(values.storageBoxId);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        message.error(getApiErrorMessage(error, '上架失败，请稍后再试'));
      }
    }
  };

  return (
    <Modal
      title={archives.length > 1 ? `批量上架（${archives.length} 份）` : '档案上架'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={loading}
      width={560}
      destroyOnClose
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message={
            archives.length === 1
              ? `档号 ${archives[0].archiveNo}｜${archives[0].title}｜${archives[0].pageCount ?? 1} 页`
              : `已选 ${archives.length} 份档案，合计 ${totalPages} 页`
          }
        />

        <Form form={form} layout="vertical">
          <Form.Item
            name="storageBoxId"
            label="存放位置"
            rules={[{ required: true, message: '请选择存放位置' }]}
            extra={
              <Button type="link" size="small" loading={matching} onClick={handleAutoMatch} style={{ padding: 0 }}>
                自动匹配可用文件盒
              </Button>
            }
          >
            <StorageLocationCascader />
          </Form.Item>
        </Form>

        {matchHint ? (
          <Alert type="info" showIcon message={matchHint} closable onClose={() => setMatchHint(null)} />
        ) : null}

        <Typography.Text type="secondary">
          选择档案室 → 柜架 → 层 → 文件盒，或使用自动匹配；系统按盒内剩余页数校验容量。
        </Typography.Text>
      </Space>
    </Modal>
  );
};

export default ArchiveShelvingModal;
