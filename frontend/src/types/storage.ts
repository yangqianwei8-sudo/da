export type StorageLayer = {
  id: string;
  cabinetId: string;
  levelNo: number;
  name?: string | null;
  description?: string | null;
  widthX: number;
  spanY: number;
  heightZ: number;
  capacity?: LayerCapacity;
  archiveCount: number;
  boxes: StorageBox[];
};

export type LayerCapacity = {
  widthX: number;
  spanY: number;
  heightZ: number;
  maxBoxSlots: number;
  usedBoxSlots: number;
  remainingBoxSlots: number;
  usedVolume: number;
  totalVolume: number;
  remainingVolume: number;
};

export type StorageBox = {
  id: string;
  layerId: string;
  code: string;
  name?: string | null;
  widthX: number;
  spanY: number;
  heightZ: number;
  capacity?: number | null;
  description?: string | null;
  status: string;
  archiveCount: number;
  remainingPageCapacity?: number | null;
  locationPath?: string;
};

export type StorageCabinet = {
  id: string;
  roomId: string;
  code: string;
  name: string;
  description?: string | null;
  status: string;
  archiveCount: number;
  layers: StorageLayer[];
};

export type ArchiveRoom = {
  id: string;
  code: string;
  name: string;
  location?: string | null;
  manager?: string | null;
  description?: string | null;
  status: string;
  archiveCount: number;
  cabinets: StorageCabinet[];
};

export type StorageTreeResponse = {
  items: ArchiveRoom[];
};

export type CascaderOption = {
  value: string;
  label: string;
  children?: CascaderOption[];
};

export type StorageRoomPayload = {
  code: string;
  name: string;
  location?: string;
  manager?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
};

export type StorageCabinetPayload = {
  code: string;
  name: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
};

export type StorageLayerPayload = {
  levelNo: number;
  name?: string;
  description?: string;
  widthX: number;
  spanY: number;
  heightZ: number;
};

export type StorageBoxPayload = {
  code: string;
  name?: string;
  widthX: number;
  spanY: number;
  heightZ: number;
  capacity?: number;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
};

export type StorageAutoMatchPayload = {
  widthX: number;
  spanY: number;
  heightZ: number;
  pageCount?: number;
  layerId?: string;
};

export type StorageAutoMatchResponse = {
  targetBox: StorageAutoMatchPayload;
  recommendedBox: {
    id: string;
    code: string;
    name?: string | null;
    locationPath: string;
    archiveCount: number;
    capacity?: number | null;
  } | null;
  existingBoxes: Array<{
    id: string;
    code: string;
    name?: string | null;
    locationPath: string;
    archiveCount: number;
    capacity?: number | null;
  }>;
  availableLayers: Array<{
    layerId: string;
    levelNo: number;
    layerName?: string | null;
    locationPath: string;
    canPlaceNewBox: boolean;
    capacity: LayerCapacity;
  }>;
};

export type BoxArchiveListResponse = {
  box: {
    id: string;
    code: string;
    name?: string | null;
    locationPath: string;
  };
  items: Array<{
    id: string;
    archiveNo: string;
    title: string;
    pageCount: number;
    category?: { code: string; name: string };
    project?: { code: string; name: string };
  }>;
  total: number;
  page: number;
  pageSize: number;
};
