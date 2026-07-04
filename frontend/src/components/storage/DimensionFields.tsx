import { Col, Form, InputNumber, Row, Typography } from 'antd';

type DimensionFieldsProps = {
  prefix: 'layer' | 'box';
  disabled?: boolean;
};

const axisLabels = {
  x: 'X 左右',
  y: 'Y 前后',
  z: 'Z 上下',
};

const DimensionFields = ({ prefix, disabled }: DimensionFieldsProps) => {
  const title = prefix === 'layer' ? '层位尺寸' : '文件盒尺寸';

  return (
    <>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
        {title}（单位 mm）：X=左右，Y=前后，Z=上下
      </Typography.Text>
      <Row gutter={12}>
        <Col span={8}>
          <Form.Item
            name="widthX"
            label={axisLabels.x}
            rules={[{ required: true, message: '请输入左右方向尺寸' }]}
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} disabled={disabled} addonAfter="mm" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item
            name="spanY"
            label={axisLabels.y}
            rules={[{ required: true, message: '请输入前后方向尺寸' }]}
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} disabled={disabled} addonAfter="mm" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item
            name="heightZ"
            label={axisLabels.z}
            rules={[{ required: true, message: '请输入上下方向尺寸' }]}
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} disabled={disabled} addonAfter="mm" />
          </Form.Item>
        </Col>
      </Row>
    </>
  );
};

export default DimensionFields;
