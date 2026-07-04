import type { BorrowMethod, BorrowRequestPayload } from '../../types/borrow';
import { useState } from 'react';
import { DatePicker, Form, Input, Modal, Radio } from 'antd';
import dayjs from 'dayjs';

type BorrowRequestModalProps = {
  open: boolean;
  onSubmit: (payload: BorrowFormValues) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
};

type BorrowFormValues = Omit<BorrowRequestPayload, 'archiveId'>;

const BorrowRequestModal = ({ open, onSubmit, onCancel, submitting }: BorrowRequestModalProps) => {
  const [borrowMethod, setBorrowMethod] = useState<BorrowMethod>('ONLINE_VIEW');

  const [form] = Form.useForm<BorrowFormValues>();

  const handleSubmit = async () => {
    const values = await form.validateFields();
    await onSubmit({
      ...values,
      plannedReturn: values.plannedReturn ? dayjs(values.plannedReturn).toISOString() : undefined,
    });
    form.resetFields();
    setBorrowMethod('ONLINE_VIEW');
  };

  return (
    <Modal
      title="发起借阅申请"
      open={open}
      onCancel={() => {
        form.resetFields();
        setBorrowMethod('ONLINE_VIEW');
        onCancel();
      }}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText="提交申请"
    >
      <Form<BorrowFormValues>
        form={form}
        layout="vertical"
        initialValues={{
          borrowMethod: 'ONLINE_VIEW',
        }}
      >
        <Form.Item name="borrowMethod" label="借阅方式" rules={[{ required: true }]}>
          <Radio.Group
            onChange={(event) => setBorrowMethod(event.target.value)}
            value={borrowMethod}
          >
            <Radio value="ONLINE_VIEW">在线查阅</Radio>
            <Radio value="ON_SITE">现场查阅</Radio>
            <Radio value="LOAN_COPY">借出复印件</Radio>
            <Radio value="DOWNLOAD">受控下载</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item
          name="plannedReturn"
          label="计划归还日期"
          rules={[
            {
              validator: (_, value) => {
                if (borrowMethod !== 'ONLINE_VIEW' && !value) {
                  return Promise.reject(new Error('请填写计划归还日期'));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="purpose" label="借阅用途">
          <Input.TextArea rows={3} placeholder="请说明借阅用途（选填）" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BorrowRequestModal;

