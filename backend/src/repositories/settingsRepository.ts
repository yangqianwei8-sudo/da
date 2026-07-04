import { prisma } from '../lib/prisma.js';

export const SETTING_DEFINITIONS = [
  { key: 'system.name', label: '系统名称', group: 'basic', defaultValue: '维海科技档案管理系统' },
  { key: 'system.orgName', label: '机构名称', group: 'basic', defaultValue: '维海科技' },
  { key: 'archive.defaultCompanyCode', label: '默认公司代码', group: 'archive', defaultValue: 'WH' },
  { key: 'archive.defaultProjectCode', label: '默认项目编号', group: 'archive', defaultValue: '0000000' },
  { key: 'archive.defaultPageCount', label: '默认页数', group: 'archive', defaultValue: '1' },
  { key: 'storage.defaultBoxWidthX', label: '默认文件盒 X (mm)', group: 'storage', defaultValue: '320' },
  { key: 'storage.defaultBoxSpanY', label: '默认文件盒 Y (mm)', group: 'storage', defaultValue: '240' },
  { key: 'storage.defaultBoxHeightZ', label: '默认文件盒 Z (mm)', group: 'storage', defaultValue: '80' },
  { key: 'storage.defaultBoxCapacity', label: '默认文件盒容量 (页)', group: 'storage', defaultValue: '300' },
  { key: 'storage.defaultLayerWidthX', label: '默认层位 X (mm)', group: 'storage', defaultValue: '900' },
  { key: 'storage.defaultLayerSpanY', label: '默认层位 Y (mm)', group: 'storage', defaultValue: '400' },
  { key: 'storage.defaultLayerHeightZ', label: '默认层位 Z (mm)', group: 'storage', defaultValue: '330' },
] as const;

export const ensureDefaultSettings = async () => {
  await Promise.all(
    SETTING_DEFINITIONS.map((item) =>
      prisma.systemSetting.upsert({
        where: { key: item.key },
        update: {},
        create: {
          key: item.key,
          value: item.defaultValue,
          label: item.label,
          group: item.group,
        },
      }),
    ),
  );
};

export const findAllSettings = () =>
  prisma.systemSetting.findMany({
    orderBy: [{ group: 'asc' }, { key: 'asc' }],
  });

export const updateSettings = async (
  entries: Record<string, string>,
  updatedBy?: string,
) => {
  const allowedKeys = new Set(SETTING_DEFINITIONS.map((item) => item.key));
  const updates = Object.entries(entries).filter(([key]) => allowedKeys.has(key));

  await prisma.$transaction(
    updates.map(([key, value]) =>
      prisma.systemSetting.update({
        where: { key },
        data: { value, updatedBy },
      }),
    ),
  );

  return findAllSettings();
};

export const getSettingValue = async (key: string, fallback?: string) => {
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  if (setting) {
    return setting.value;
  }
  const definition = SETTING_DEFINITIONS.find((item) => item.key === key);
  return definition?.defaultValue ?? fallback;
};
