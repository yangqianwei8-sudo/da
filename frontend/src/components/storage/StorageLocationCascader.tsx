import { Cascader } from 'antd';
import type { DefaultOptionType } from 'antd/es/cascader';
import { useMemo } from 'react';
import { useStorageCascaderOptions } from '../../services/storageService';

type StorageLocationCascaderProps = {
  value?: string | null;
  onChange?: (boxId: string | null) => void;
  disabled?: boolean;
};

const findPathByBoxId = (options: DefaultOptionType[], boxId: string): string[] | undefined => {
  for (const room of options) {
    for (const cabinet of room.children ?? []) {
      for (const layer of cabinet.children ?? []) {
        for (const box of layer.children ?? []) {
          if (box.value === boxId) {
            return [String(room.value), String(cabinet.value), String(layer.value), String(box.value)];
          }
        }
      }
    }
  }
  return undefined;
};

const StorageLocationCascader = ({ value, onChange, disabled }: StorageLocationCascaderProps) => {
  const { data: options = [], isLoading } = useStorageCascaderOptions();

  const cascaderValue = useMemo(() => {
    if (!value) return undefined;
    return findPathByBoxId(options, value);
  }, [options, value]);

  return (
    <Cascader
      allowClear
      showSearch
      changeOnSelect={false}
      placeholder={isLoading ? '加载库房清单...' : '档案室 / 柜架 / 层 / 文件盒'}
      options={options}
      value={cascaderValue}
      disabled={disabled || isLoading}
      onChange={(selected) => {
        const boxId = selected?.[3];
        onChange?.(boxId ? String(boxId) : null);
      }}
    />
  );
};

export default StorageLocationCascader;
