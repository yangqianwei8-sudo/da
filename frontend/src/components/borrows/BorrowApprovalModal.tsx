import { DatePicker, Form, Input, Modal, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import type { BorrowRecord } from '../../types/borrow';

export type BorrowApprovalFormValues = {
  plannedReturn?: dayjs.Dayjs;
  comment?: string;
};

type BorrowApprovalModalProps = {
  open: boolean;
  mode: 'approve' | 'reject';
  record: BorrowRecord | null;
  loading?: boolean;
  onSubmit: (values: { plannedReturn?: string; comment?: string }) => Promise<void> | void;
  onCancel: () => void;
};

const BorrowApprovalModal = ({ open, mode, record, loading, onSubmit, onCancel }: BorrowApprovalModalProps) => {
  const [form] = Form.useForm<BorrowApprovalFormValues>();
  const isApprove = mode === 'approve';
  const requiresReturnDate = isApprove && record?.borrowMethod !== 'ONLINE_VIEW';

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        plannedReturn: record?.plannedReturn ? dayjs(record.plannedReturn) : undefined,
        comment: undefined,
      });
    } else {
      form.resetFields();
    }
  }, [open, record, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    await onSubmit({
      plannedReturn: values.plannedReturn ? values.plannedReturn.toISOString() : undefined,
      comment: values.comment?.trim() || undefined,
    });
    form.resetFields();
  };

  return (
    <Modal
      title={isApprove ? '审批借阅申请' : '驳回借阅申请'}
      open={open}
      onCancel={() => {
        form.resetFields();
        onCancel();
      }}
      onOk={handleOk}
      okText={isApprove ? '确认通过' : '确认驳回'}
      cancelText="取消"
      confirmLoading={loading}
      destroyOnClose
    >
      {record ? (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          档案：{record.archive?.archiveNo ?? ''}｜{record.archive?.title ?? ''}
        </Typography.Paragraph>
      ) : null}
      <Form<BorrowApprovalFormValues>
        form={form}
        layout="vertical"
        initialValues={{
          plannedReturn: record?.plannedReturn ? dayjs(record.plannedReturn) : undefined,
        }}
      >
        {isApprove ? (
          <Form.Item
            name="plannedReturn"
            label="计划归还日期"
            rules={
              requiresReturnDate
                ? [{ required: true, message: '请填写计划归还日期' }]
                : []
            }
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        ) : null}
        <Form.Item name="comment" label="审批意见">
          <Input.TextArea rows={3} placeholder="可填写审批意见" maxLength={500} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BorrowApprovalModal;
