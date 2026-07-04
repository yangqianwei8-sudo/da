type StoragePathParts = {
  code: string;
  name?: string | null;
  layer: {
    levelNo: number;
    cabinet: {
      code: string;
      name: string;
      room: {
        code: string;
        name: string;
      };
    };
  };
};

export const buildStorageLocationPath = (box: StoragePathParts) => {
  const room = box.layer.cabinet.room;
  const cabinet = box.layer.cabinet;
  const layer = box.layer;
  const boxLabel = box.name ? `${box.code}盒(${box.name})` : `${box.code}盒`;
  return `${room.name}(${room.code}) / ${cabinet.name}(${cabinet.code}) / 第${layer.levelNo}层 / ${boxLabel}`;
};

export const storageBoxInclude = {
  layer: {
    include: {
      cabinet: {
        include: {
          room: true,
        },
      },
    },
  },
} as const;
