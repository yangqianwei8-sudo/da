import { Drawer } from 'antd';
import type { Archive, ArchivePayload } from '../../types/archive';
import ArchiveForm, { toInitialFormValues } from './ArchiveForm';

type ArchiveFormDrawerProps = {
  open: boolean;
  mode: 'create' | 'update';
  loading?: boolean;
  archive?: Archive;
  onClose: () => void;
  onSubmit: (
    payload: ArchivePayload,
    attachment?: { file: File; versionLabel?: string },
  ) => Promise<void> | void;
};

const ArchiveFormDrawer = ({ open, mode, loading, archive, onClose, onSubmit }: ArchiveFormDrawerProps) => {
  const initialValues = mode === 'update' ? toInitialFormValues(archive) : undefined;

  return (
    <Drawer
      width={780}
      title={mode === 'create' ? '新建档案' : `编辑档案 · ${archive?.archiveNo ?? ''}`}
      onClose={onClose}
      open={open}
      destroyOnClose
      maskClosable={!loading}
      styles={{ body: { paddingBottom: 24 } }}
    >
      <ArchiveForm
        mode={mode}
        archiveId={archive?.id}
        initialValues={initialValues}
        loading={loading}
        onSubmit={onSubmit}
      />
    </Drawer>
  );
};

export default ArchiveFormDrawer;
