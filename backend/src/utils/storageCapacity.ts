export type Dimensions3D = {
  widthX: number;
  spanY: number;
  heightZ: number;
};

export type BoxDimensions = {
  widthX: number;
  spanY: number;
  heightZ: number;
};

export type LayerCapacitySummary = {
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

export const boxVolume = (box: BoxDimensions) => box.widthX * box.spanY * box.heightZ;

export const layerVolume = (layer: Dimensions3D) => layer.widthX * layer.spanY * layer.heightZ;

export const boxFitsLayerBounds = (layer: Dimensions3D, box: BoxDimensions) =>
  box.widthX <= layer.widthX && box.spanY <= layer.spanY && box.heightZ <= layer.heightZ;

export const calculateMaxBoxSlots = (layer: Dimensions3D, box: BoxDimensions) => {
  if (!boxFitsLayerBounds(layer, box)) {
    return 0;
  }
  const xSlots = Math.floor(layer.widthX / box.widthX);
  const ySlots = Math.floor(layer.spanY / box.spanY);
  const zSlots = Math.floor(layer.heightZ / box.heightZ);
  return xSlots * ySlots * zSlots;
};

export const summarizeLayerCapacity = (
  layer: Dimensions3D,
  boxes: BoxDimensions[],
  referenceBox?: BoxDimensions,
): LayerCapacitySummary => {
  const totalVolume = layerVolume(layer);
  const usedVolume = boxes.reduce((sum, box) => sum + boxVolume(box), 0);
  const slotBox = referenceBox ?? boxes[0];
  const maxBoxSlots = slotBox ? calculateMaxBoxSlots(layer, slotBox) : 0;

  return {
    ...layer,
    maxBoxSlots,
    usedBoxSlots: boxes.length,
    remainingBoxSlots: Math.max(maxBoxSlots - boxes.length, 0),
    usedVolume,
    totalVolume,
    remainingVolume: Math.max(totalVolume - usedVolume, 0),
  };
};

export const assertBoxFitsOnLayer = (
  layer: Dimensions3D,
  newBox: BoxDimensions,
  existingBoxes: BoxDimensions[],
) => {
  if (!boxFitsLayerBounds(layer, newBox)) {
    throw new Error('文件盒尺寸超出层位边界（X左右×Y前后×Z上下 不得超过层位对应尺寸）');
  }

  const maxSlots = calculateMaxBoxSlots(layer, newBox);
  if (maxSlots <= 0) {
    throw new Error('当前层位尺寸无法容纳该规格的文件盒');
  }

  if (existingBoxes.length >= maxSlots) {
    throw new Error(`层位已满，最多可放置 ${maxSlots} 个该规格文件盒`);
  }

  const usedVolume = existingBoxes.reduce((sum, box) => sum + boxVolume(box), 0);
  if (usedVolume + boxVolume(newBox) > layerVolume(layer)) {
    throw new Error('层位剩余容积不足，无法放置该文件盒');
  }
};

/** 文件盒建议容量单位为「页」 */
export const boxHasPageCapacity = (usedPages: number, capacity?: number | null, incomingPages = 0) =>
  capacity == null || usedPages + incomingPages <= capacity;

export type MatchableBox = BoxDimensions & {
  id: string;
  code: string;
  name?: string | null;
  capacity?: number | null;
  usedPages: number;
  archiveCount: number;
  locationPath: string;
};

export const rankBoxesForArchive = (boxes: MatchableBox[], incomingPages = 1) =>
  boxes
    .filter((box) => boxHasPageCapacity(box.usedPages, box.capacity, incomingPages))
    .sort((a, b) => {
      const aFill = a.capacity ? a.usedPages / a.capacity : a.usedPages;
      const bFill = b.capacity ? b.usedPages / b.capacity : b.usedPages;
      return aFill - bFill;
    });

export const dimensionsMatch = (a: BoxDimensions, b: BoxDimensions, tolerance = 0.01) =>
  Math.abs(a.widthX - b.widthX) <= tolerance &&
  Math.abs(a.spanY - b.spanY) <= tolerance &&
  Math.abs(a.heightZ - b.heightZ) <= tolerance;
