import {
  DeleteOutlined,
  EditOutlined,
  FolderAddOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tree,
  Typography,
  message,
} from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  useBoxArchives,
  useStorageMutations,
  useStorageTree,
} from '../../services/storageService';
import DimensionFields from '../../components/storage/DimensionFields';
import type {
  ArchiveRoom,
  StorageBox,
  StorageBoxPayload,
  StorageCabinet,
  StorageCabinetPayload,
  StorageLayer,
  StorageLayerPayload,
  StorageRoomPayload,
} from '../../types/storage';

type NodeType = 'room' | 'cabinet' | 'layer' | 'box';

type SelectedNode =
  | { type: 'room'; data: ArchiveRoom }
  | { type: 'cabinet'; data: StorageCabinet; roomId: string }
  | { type: 'layer'; data: StorageLayer; cabinetId: string }
  | { type: 'box'; data: StorageBox; layerId: string };

type ModalState =
  | { mode: 'create'; nodeType: NodeType; parentId: string }
  | { mode: 'edit'; nodeType: NodeType; node: SelectedNode['data'] };

const statusOptions = [
  { value: 'ACTIVE', label: '启用' },
  { value: 'INACTIVE', label: '停用' },
];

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

const pickBoxFormValues = (data: StorageBox) => ({
  code: data.code,
  name: data.name ?? undefined,
  widthX: data.widthX,
  spanY: data.spanY,
  heightZ: data.heightZ,
  capacity: data.capacity ?? undefined,
  description: data.description ?? undefined,
  status: data.status,
});

const pickBoxPayload = (values: Record<string, unknown>): Partial<StorageBoxPayload> => ({
  ...(values.code != null ? { code: values.code as string } : {}),
  name: (values.name as string | undefined) ?? undefined,
  widthX: values.widthX as number,
  spanY: values.spanY as number,
  heightZ: values.heightZ as number,
  capacity: values.capacity != null ? (values.capacity as number) : undefined,
  description: (values.description as string | undefined) ?? undefined,
  status: values.status as StorageBoxPayload['status'] | undefined,
});

const StorageManagementPage = () => {
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [boxArchivePage, setBoxArchivePage] = useState(1);
  const [form] = Form.useForm();

  const { data, isLoading, refetch } = useStorageTree();
  const mutations = useStorageMutations();

  const selectedBoxId = selectedNode?.type === 'box' ? selectedNode.data.id : undefined;
  const { data: boxArchives, isLoading: boxArchivesLoading } = useBoxArchives(selectedBoxId, boxArchivePage);

  const treeData = useMemo<DataNode[]>(() => {
    return (data?.items ?? []).map((room) => ({
      key: `room:${room.id}`,
      title: `${room.code}｜${room.name} (${room.archiveCount}份)`,
      children: room.cabinets.map((cabinet) => ({
        key: `cabinet:${cabinet.id}`,
        title: `${cabinet.code}｜${cabinet.name} (${cabinet.archiveCount}份)`,
        children: cabinet.layers.map((layer) => ({
          key: `layer:${layer.id}`,
          title: `第${layer.levelNo}层${layer.name ? `(${layer.name})` : ''} (${layer.archiveCount}份)`,
          children: layer.boxes.map((box) => ({
            key: `box:${box.id}`,
            title: `${box.code}盒${box.name ? `(${box.name})` : ''} [${box.archiveCount}份]`,
            isLeaf: true,
          })),
        })),
      })),
    }));
  }, [data?.items]);

  const resolveSelectedNode = (key: string): SelectedNode | null => {
    const [type, id] = key.split(':') as [NodeType, string];
    for (const room of data?.items ?? []) {
      if (type === 'room' && room.id === id) {
        return { type: 'room', data: room };
      }
      for (const cabinet of room.cabinets) {
        if (type === 'cabinet' && cabinet.id === id) {
          return { type: 'cabinet', data: cabinet, roomId: room.id };
        }
        for (const layer of cabinet.layers) {
          if (type === 'layer' && layer.id === id) {
            return { type: 'layer', data: layer, cabinetId: cabinet.id };
          }
          for (const box of layer.boxes) {
            if (type === 'box' && box.id === id) {
              return { type: 'box', data: box, layerId: layer.id };
            }
          }
        }
      }
    }
    return null;
  };

  const openCreateModal = (nodeType: NodeType, parentId: string) => {
    form.resetFields();
    if (nodeType === 'layer') {
      form.setFieldsValue({ levelNo: 1, widthX: 900, spanY: 400, heightZ: 330 });
    }
    if (nodeType === 'box') {
      form.setFieldsValue({ widthX: 320, spanY: 240, heightZ: 80, capacity: 300 });
    }
    setModalState({ mode: 'create', nodeType, parentId });
  };

  const openEditModal = (node: SelectedNode) => {
    form.resetFields();
    setModalState({ mode: 'edit', nodeType: node.type, node: node.data });
    if (node.type === 'box') {
      form.setFieldsValue(pickBoxFormValues(node.data));
    } else {
      form.setFieldsValue(node.data);
    }
  };

  const closeModal = () => {
    setModalState(null);
    form.resetFields();
  };

  const handleSubmit = async () => {
    if (!modalState) return;
    const values = await form.validateFields();

    try {
      if (modalState.mode === 'create') {
        if (modalState.nodeType === 'room') {
          await mutations.createRoom.mutateAsync(values as StorageRoomPayload);
        } else if (modalState.nodeType === 'cabinet') {
          await mutations.createCabinet.mutateAsync({
            roomId: modalState.parentId,
            payload: values as StorageCabinetPayload,
          });
        } else if (modalState.nodeType === 'layer') {
          await mutations.createLayer.mutateAsync({
            cabinetId: modalState.parentId,
            payload: values as StorageLayerPayload,
          });
        } else {
          await mutations.createBox.mutateAsync({
            layerId: modalState.parentId,
            payload: values as StorageBoxPayload,
          });
        }
        message.success('创建成功');
      } else {
        const { nodeType, node } = modalState;
        if (nodeType === 'room') {
          await mutations.updateRoom.mutateAsync({ id: node.id, payload: values });
        } else if (nodeType === 'cabinet') {
          await mutations.updateCabinet.mutateAsync({ id: node.id, payload: values });
        } else if (nodeType === 'layer') {
          await mutations.updateLayer.mutateAsync({ id: node.id, payload: values });
        } else {
          await mutations.updateBox.mutateAsync({ id: node.id, payload: pickBoxPayload(values) });
        }
        message.success('更新成功');
      }
      closeModal();
      refetch();
    } catch (error) {
      message.error(getApiErrorMessage(error, '操作失败，请检查编号是否重复或必填项'));
    }
  };

  const handleDelete = async () => {
    if (!selectedNode) return;
    try {
      if (selectedNode.type === 'room') {
        await mutations.deleteRoom.mutateAsync(selectedNode.data.id);
      } else if (selectedNode.type === 'cabinet') {
        await mutations.deleteCabinet.mutateAsync(selectedNode.data.id);
      } else if (selectedNode.type === 'layer') {
        await mutations.deleteLayer.mutateAsync(selectedNode.data.id);
      } else {
        await mutations.deleteBox.mutateAsync(selectedNode.data.id);
      }
      message.success('删除成功');
      setSelectedNode(null);
      refetch();
    } catch {
      message.error('删除失败，请先清空下级节点或盒内档案');
    }
  };

  const renderModalTitle = () => {
    if (!modalState) return '';
    const action = modalState.mode === 'create' ? '新建' : '编辑';
    const labels: Record<NodeType, string> = {
      room: '档案室',
      cabinet: '柜架',
      layer: '层位',
      box: '文件盒',
    };
    return `${action}${labels[modalState.nodeType]}`;
  };

  const renderFormFields = () => {
    if (!modalState) return null;
    const isEdit = modalState.mode === 'edit';

    if (modalState.nodeType === 'room') {
      return (
        <>
          <Form.Item name="code" label="档案室编号" rules={[{ required: true, message: '请输入编号' }]}>
            <Input placeholder="如 A" disabled={isEdit} />
          </Form.Item>
          <Form.Item name="name" label="档案室名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如 主档案室" />
          </Form.Item>
          <Form.Item name="location" label="物理位置">
            <Input placeholder="如 总部大楼 3F" />
          </Form.Item>
          <Form.Item name="manager" label="负责人">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={statusOptions} allowClear placeholder="默认启用" />
          </Form.Item>
        </>
      );
    }

    if (modalState.nodeType === 'cabinet') {
      return (
        <>
          <Form.Item name="code" label="柜架编号" rules={[{ required: true, message: '请输入编号' }]}>
            <Input placeholder="如 01" disabled={isEdit} />
          </Form.Item>
          <Form.Item name="name" label="柜架名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如 1号密集柜" />
          </Form.Item>
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={statusOptions} allowClear placeholder="默认启用" />
          </Form.Item>
        </>
      );
    }

    if (modalState.nodeType === 'layer') {
      return (
        <>
          <Form.Item name="levelNo" label="层号" rules={[{ required: true, message: '请输入层号' }]}>
            <InputNumber min={1} max={99} style={{ width: '100%' }} disabled={isEdit} />
          </Form.Item>
          <Form.Item name="name" label="层位名称">
            <Input placeholder="如 上层" />
          </Form.Item>
          <DimensionFields prefix="layer" disabled={false} />
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={3} />
          </Form.Item>
        </>
      );
    }

    return (
      <>
        <Form.Item name="code" label="文件盒编号" rules={[{ required: true, message: '请输入编号' }]}>
          <Input placeholder="如 01" disabled={isEdit} />
        </Form.Item>
        <Form.Item name="name" label="文件盒名称">
          <Input placeholder="如 立项资料盒" />
        </Form.Item>
        <DimensionFields prefix="box" />
        <Form.Item name="capacity" label="建议容量（页）">
          <InputNumber min={1} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="description" label="说明">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="status" label="状态">
          <Select options={statusOptions} allowClear placeholder="默认启用" />
        </Form.Item>
      </>
    );
  };

  const childTypeMap: Record<NodeType, NodeType | null> = {
    room: 'cabinet',
    cabinet: 'layer',
    layer: 'box',
    box: null,
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card
        title="库房结构化清单"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreateModal('room', '')}>
            新建档案室
          </Button>
        }
      >
        <Typography.Paragraph type="secondary">
          按「档案室 → 柜架 → 层 → 文件盒」四级结构维护库房清单。层位配置宽×高×深，文件盒配置宽×高×厚，系统据此自动计算容量并匹配上架位置。
        </Typography.Paragraph>
        <Row gutter={16}>
          <Col xs={24} lg={10}>
            <Card size="small" title="库房结构树" loading={isLoading}>
              <Tree
                showLine
                treeData={treeData}
                onSelect={(keys) => {
                  const key = String(keys[0] ?? '');
                  if (!key) {
                    setSelectedNode(null);
                    return;
                  }
                  const node = resolveSelectedNode(key);
                  setSelectedNode(node);
                  setBoxArchivePage(1);
                }}
              />
            </Card>
          </Col>
          <Col xs={24} lg={14}>
            <Card
              size="small"
              title="节点详情"
              extra={
                selectedNode ? (
                  <Space>
                    {childTypeMap[selectedNode.type] ? (
                      <Button
                        icon={<FolderAddOutlined />}
                        onClick={() =>
                          openCreateModal(
                            childTypeMap[selectedNode.type]!,
                            selectedNode.type === 'room'
                              ? selectedNode.data.id
                              : selectedNode.type === 'cabinet'
                                ? selectedNode.data.id
                                : selectedNode.type === 'layer'
                                  ? selectedNode.data.id
                                  : '',
                          )
                        }
                      >
                        添加下级
                      </Button>
                    ) : null}
                    <Button icon={<EditOutlined />} onClick={() => openEditModal(selectedNode)}>
                      编辑
                    </Button>
                    <Popconfirm title="确认删除该节点？" onConfirm={handleDelete}>
                      <Button danger icon={<DeleteOutlined />}>
                        删除
                      </Button>
                    </Popconfirm>
                  </Space>
                ) : null
              }
            >
              {!selectedNode ? (
                <Typography.Text type="secondary">请在左侧选择档案室、柜架、层位或文件盒查看详情。</Typography.Text>
              ) : selectedNode.type === 'room' ? (
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="编号">{selectedNode.data.code}</Descriptions.Item>
                  <Descriptions.Item label="名称">{selectedNode.data.name}</Descriptions.Item>
                  <Descriptions.Item label="位置">{selectedNode.data.location ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="负责人">{selectedNode.data.manager ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="档案数量">{selectedNode.data.archiveCount} 份</Descriptions.Item>
                  <Descriptions.Item label="状态">
                    <Tag color={selectedNode.data.status === 'ACTIVE' ? 'green' : 'default'}>
                      {selectedNode.data.status === 'ACTIVE' ? '启用' : '停用'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="说明">{selectedNode.data.description ?? '-'}</Descriptions.Item>
                </Descriptions>
              ) : selectedNode.type === 'cabinet' ? (
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="编号">{selectedNode.data.code}</Descriptions.Item>
                  <Descriptions.Item label="名称">{selectedNode.data.name}</Descriptions.Item>
                  <Descriptions.Item label="层数">{selectedNode.data.layers.length}</Descriptions.Item>
                  <Descriptions.Item label="档案数量">{selectedNode.data.archiveCount} 份</Descriptions.Item>
                  <Descriptions.Item label="说明">{selectedNode.data.description ?? '-'}</Descriptions.Item>
                </Descriptions>
              ) : selectedNode.type === 'layer' ? (
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="层号">第 {selectedNode.data.levelNo} 层</Descriptions.Item>
                  <Descriptions.Item label="名称">{selectedNode.data.name ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="层位尺寸 (mm)">
                    X{selectedNode.data.widthX} × Y{selectedNode.data.spanY} × Z{selectedNode.data.heightZ}
                  </Descriptions.Item>
                  <Descriptions.Item label="盒位容量">
                    已用 {selectedNode.data.capacity?.usedBoxSlots ?? selectedNode.data.boxes.length} / 最多{' '}
                    {selectedNode.data.capacity?.maxBoxSlots ?? '-'} 个
                  </Descriptions.Item>
                  <Descriptions.Item label="剩余盒位">
                    {selectedNode.data.capacity?.remainingBoxSlots ?? '-'} 个
                  </Descriptions.Item>
                  <Descriptions.Item label="档案数量">{selectedNode.data.archiveCount} 份</Descriptions.Item>
                  <Descriptions.Item label="说明">{selectedNode.data.description ?? '-'}</Descriptions.Item>
                </Descriptions>
              ) : (
                <>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="编号">{selectedNode.data.code}盒</Descriptions.Item>
                    <Descriptions.Item label="名称">{selectedNode.data.name ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="盒尺寸 (mm)">
                      X{selectedNode.data.widthX} × Y{selectedNode.data.spanY} × Z{selectedNode.data.heightZ}
                    </Descriptions.Item>
                    <Descriptions.Item label="建议容量">{selectedNode.data.capacity ?? '-'} 页</Descriptions.Item>
                    <Descriptions.Item label="已用页数">
                      {selectedNode.data.capacity != null && selectedNode.data.remainingPageCapacity != null
                        ? selectedNode.data.capacity - selectedNode.data.remainingPageCapacity
                        : '-'}
                      {selectedNode.data.capacity != null ? ' 页' : ''}
                    </Descriptions.Item>
                    <Descriptions.Item label="剩余页数">
                      {selectedNode.data.remainingPageCapacity ?? '-'}
                      {selectedNode.data.remainingPageCapacity != null ? ' 页' : ''}
                    </Descriptions.Item>
                    <Descriptions.Item label="已存档案">{selectedNode.data.archiveCount} 份</Descriptions.Item>
                    <Descriptions.Item label="完整路径">{selectedNode.data.locationPath ?? '-'}</Descriptions.Item>
                  </Descriptions>
                  <Typography.Title level={5} style={{ marginTop: 16 }}>
                    盒内档案清单
                  </Typography.Title>
                  <Table
                    size="small"
                    rowKey="id"
                    loading={boxArchivesLoading}
                    dataSource={boxArchives?.items ?? []}
                    pagination={{
                      current: boxArchivePage,
                      total: boxArchives?.total ?? 0,
                      pageSize: boxArchives?.pageSize ?? 10,
                      onChange: setBoxArchivePage,
                    }}
                    columns={[
                      { title: '档号', dataIndex: 'archiveNo' },
                      { title: '题名', dataIndex: 'title' },
                      { title: '页数', dataIndex: 'pageCount' },
                      {
                        title: '操作',
                        render: (_, record) => <Link to={`/archives/${record.id}`}>查看</Link>,
                      },
                    ]}
                  />
                </>
              )}
            </Card>
          </Col>
        </Row>
      </Card>

      <Modal
        title={renderModalTitle()}
        open={Boolean(modalState)}
        onCancel={closeModal}
        onOk={handleSubmit}
        confirmLoading={
          mutations.createRoom.isPending ||
          mutations.updateRoom.isPending ||
          mutations.createCabinet.isPending ||
          mutations.updateCabinet.isPending ||
          mutations.createLayer.isPending ||
          mutations.updateLayer.isPending ||
          mutations.createBox.isPending ||
          mutations.updateBox.isPending
        }
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          {renderFormFields()}
        </Form>
      </Modal>
    </Space>
  );
};

export default StorageManagementPage;
