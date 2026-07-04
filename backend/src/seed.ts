import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma.js';
import { logger } from './utils/logger.js';

const archiveCategories = [
  { code: '01', name: '立项与合同', description: '项目立项及合同资料' },
  { code: '02', name: '过程优化', description: '优化过程资料' },
  { code: '03', name: '精细化审图', description: '审图资料与意见' },
  { code: '04', name: '设计咨询', description: '全过程咨询记录' },
  { code: '05', name: '成果交付', description: '成果文件、交付清单' },
  { code: '06', name: '项目总结', description: '总结、回访与知识沉淀' },
];

const projectSeeds = [
  { code: '2025001', name: '成都示范项目优化', status: 'ACTIVE' },
  { code: '2025002', name: '北京总部装修项目', status: 'PLANNING' },
  { code: '2024008', name: '上海轨交配套设计', status: 'ACTIVE' },
];

const archiveSeeds = [
  {
    archiveNo: 'WH-2025001-01-001',
    title: '成都示范项目立项批复',
    categoryCode: '01',
    projectCode: '2025001',
    createdDate: new Date('2025-01-08'),
  },
  {
    archiveNo: 'WH-2025001-02-001',
    title: '成都示范项目优化方案（第一版）',
    categoryCode: '02',
    projectCode: '2025001',
    createdDate: new Date('2025-02-16'),
  },
  {
    archiveNo: 'WH-2025001-03-001',
    title: '成都示范项目第一轮审图意见汇总',
    categoryCode: '03',
    projectCode: '2025001',
    createdDate: new Date('2025-03-01'),
  },
  {
    archiveNo: 'WH-2025001-04-001',
    title: '成都示范项目全过程咨询纪要',
    categoryCode: '04',
    projectCode: '2025001',
    createdDate: new Date('2025-04-12'),
  },
  {
    archiveNo: 'WH-2025001-05-001',
    title: '成都示范项目交付成果清单',
    categoryCode: '05',
    projectCode: '2025001',
    createdDate: new Date('2025-05-06'),
  },
  {
    archiveNo: 'WH-2024008-02-001',
    title: '上海轨交配套设计优化说明',
    categoryCode: '02',
    projectCode: '2024008',
    createdDate: new Date('2024-11-20'),
  },
  {
    archiveNo: 'WH-2024008-06-001',
    title: '上海轨交项目总结报告',
    categoryCode: '06',
    projectCode: '2024008',
    createdDate: new Date('2025-02-25'),
  },
];

const extractArchiveParts = (archiveNo: string) => {
  const [companyCode, projectCode, categoryCode, sequence] = archiveNo.split('-');
  return {
    companyCode,
    projectCode,
    categoryCode,
    sequenceNumber: Number.parseInt(sequence ?? '0', 10),
  };
};

const borrowSeeds = [
  {
    id: 'seed-borrow-001',
    archiveNo: 'WH-2025001-01-001',
    borrowerId: 'U-1001',
    borrowerName: '王敏',
    status: 'PENDING',
    borrowMethod: 'ON_SITE',
    plannedReturn: new Date('2025-03-05'),
  },
  {
    id: 'seed-borrow-002',
    archiveNo: 'WH-2025001-02-001',
    borrowerId: 'U-1002',
    borrowerName: '李强',
    status: 'APPROVED',
    borrowMethod: 'ONLINE_VIEW',
    plannedReturn: new Date('2025-03-18'),
  },
  {
    id: 'seed-borrow-003',
    archiveNo: 'WH-2025001-03-001',
    borrowerId: 'U-1003',
    borrowerName: '陈晓',
    status: 'BORROWED',
    borrowMethod: 'LOAN_COPY',
    plannedReturn: new Date('2025-03-22'),
  },
  {
    id: 'seed-borrow-004',
    archiveNo: 'WH-2025001-04-001',
    borrowerId: 'U-1004',
    borrowerName: '赵林',
    status: 'RETURNED',
    borrowMethod: 'DOWNLOAD',
    plannedReturn: new Date('2025-04-20'),
    actualReturn: new Date('2025-04-18'),
  },
  {
    id: 'seed-borrow-005',
    archiveNo: 'WH-2025001-05-001',
    borrowerId: 'U-1005',
    borrowerName: '孙冰',
    status: 'OVERDUE',
    borrowMethod: 'ON_SITE',
    plannedReturn: new Date('2025-05-30'),
  },
  {
    id: 'seed-borrow-006',
    archiveNo: 'WH-2024008-02-001',
    borrowerId: 'U-1006',
    borrowerName: '刘浩',
    status: 'REJECTED',
    borrowMethod: 'ON_SITE',
    plannedReturn: new Date('2024-12-18'),
  },
  {
    id: 'seed-borrow-007',
    archiveNo: 'WH-2024008-06-001',
    borrowerId: 'U-1007',
    borrowerName: '郑月',
    status: 'CANCELLED',
    borrowMethod: 'ONLINE_VIEW',
    plannedReturn: new Date('2025-03-10'),
  },
];

async function seedStorageLocations() {
  const room = await prisma.archiveRoom.upsert({
    where: { code: 'A' },
    update: {},
    create: {
      code: 'A',
      name: '主档案室',
      location: '总部大楼 3F',
      manager: '档案管理员',
      description: '存放项目及行政纸质档案',
    },
  });

  const cabinet = await prisma.storageCabinet.upsert({
    where: { roomId_code: { roomId: room.id, code: '01' } },
    update: {},
    create: {
      code: '01',
      name: '1号密集柜',
      room: { connect: { id: room.id } },
    },
  });

  const layers = await Promise.all(
    [1, 2, 3].map((levelNo) =>
      prisma.storageLayer.upsert({
        where: { cabinetId_levelNo: { cabinetId: cabinet.id, levelNo } },
        update: {
          widthX: 900,
          spanY: 400,
          heightZ: 330,
        },
        create: {
          levelNo,
          name: levelNo === 1 ? '上层' : levelNo === 2 ? '中层' : '下层',
          widthX: 900,
          spanY: 400,
          heightZ: 330,
          cabinet: { connect: { id: cabinet.id } },
        },
      }),
    ),
  );

  const boxes = await Promise.all(
    layers.flatMap((layer) =>
      ['01', '02', '03'].map((code) =>
        prisma.storageBox.upsert({
          where: { layerId_code: { layerId: layer.id, code } },
          update: {
            widthX: 320,
            spanY: 240,
            heightZ: 80,
          },
          create: {
            code,
            name: `${layer.levelNo}层-${code}号盒`,
            widthX: 320,
            spanY: 240,
            heightZ: 80,
            capacity: 300,
            layer: { connect: { id: layer.id } },
          },
        }),
      ),
    ),
  );

  return { room, cabinet, layers, boxes };
}

async function main() {
  logger.info('Seeding database with baseline data...');

  const headquarters = await prisma.orgUnit.upsert({
    where: { code: 'WH-HQ' },
    update: {},
    create: {
      code: 'WH-HQ',
      name: '维海科技总部',
      type: 'HEADQUARTERS',
    },
  });

  const projects = await Promise.all(
    projectSeeds.map((project) =>
      prisma.project.upsert({
        where: { code: project.code },
        update: {},
        create: {
          ...project,
          orgUnit: { connect: { id: headquarters.id } },
        },
      }),
    ),
  );

  const projectMap = new Map(projects.map((project) => [project.code, project]));

  const [adminRole, archiveRole, projectRole, employeeRole] = await Promise.all([
    prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN', description: '系统管理员', permissions: '["*"]' },
    }),
    prisma.role.upsert({
      where: { name: 'ARCHIVE_MANAGER' },
      update: {},
      create: { name: 'ARCHIVE_MANAGER', description: '档案管理员', permissions: '["archive:manage"]' },
    }),
    prisma.role.upsert({
      where: { name: 'PROJECT_MANAGER' },
      update: {},
      create: { name: 'PROJECT_MANAGER', description: '项目负责人', permissions: '["project:manage"]' },
    }),
    prisma.role.upsert({
      where: { name: 'EMPLOYEE' },
      update: {},
      create: { name: 'EMPLOYEE', description: '普通员工', permissions: '[]' },
    }),
  ]);

  const ensureUserWithRoles = async (params: {
    username: string;
    fullName: string;
    password: string;
    orgUnitId: string;
    roleIds: string[];
    email?: string;
    phone?: string;
  }) => {
    const { username, fullName, password, orgUnitId, roleIds, email, phone } = params;
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.upsert({
      where: { username },
      update: {
        passwordHash,
        fullName,
        status: 'ACTIVE',
        email: email ?? undefined,
        phone: phone ?? undefined,
        orgUnit: { connect: { id: orgUnitId } },
      },
      create: {
        username,
        passwordHash,
        fullName,
        status: 'ACTIVE',
        email: email ?? undefined,
        phone: phone ?? undefined,
        orgUnit: { connect: { id: orgUnitId } },
      },
    });

    await Promise.all(
      roleIds.map((roleId) =>
        prisma.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId } },
          update: {},
          create: { userId: user.id, roleId },
        }),
      ),
    );

    return user;
  };

  await ensureUserWithRoles({
    username: 'admin',
    fullName: '系统管理员',
    password: 'admin123',
    orgUnitId: headquarters.id,
    roleIds: [adminRole.id, archiveRole.id, projectRole.id, employeeRole.id],
    email: 'admin@weihai-tech.com',
    phone: '13900000000',
  });

  await ensureUserWithRoles({
    username: '13800000001',
    fullName: '档案管理员',
    password: 'T159357',
    orgUnitId: headquarters.id,
    roleIds: [archiveRole.id, employeeRole.id],
    phone: '13800000001',
  });

  await ensureUserWithRoles({
    username: '13800000002',
    fullName: '项目负责人',
    password: 'T159357',
    orgUnitId: headquarters.id,
    roleIds: [projectRole.id, employeeRole.id],
    phone: '13800000002',
  });

  await ensureUserWithRoles({
    username: '13800000003',
    fullName: '普通员工',
    password: 'T159357',
    orgUnitId: headquarters.id,
    roleIds: [employeeRole.id],
    phone: '13800000003',
  });

  const categories = await Promise.all(
    archiveCategories.map((category) =>
      prisma.archiveCategory.upsert({
        where: { code: category.code },
        update: {},
        create: category,
      }),
    ),
  );

  const categoryMap = new Map(categories.map((category) => [category.code, category.id]));

  const { boxes } = await seedStorageLocations();
  const defaultBox = boxes[0];

  const archives = await Promise.all(
    archiveSeeds.map((archive) => {
      const { companyCode, projectCode, categoryCode, sequenceNumber } = extractArchiveParts(
        archive.archiveNo,
      );
      const project = projectMap.get(archive.projectCode) ?? projects[0];
      const categoryId = categoryMap.get(archive.categoryCode);
      if (!categoryId) {
        throw new Error(`缺少档案分类 ${archive.categoryCode} 的种子数据`);
      }

      return prisma.archive.upsert({
        where: { archiveNo: archive.archiveNo },
        update: {
          title: archive.title,
          createdDate: archive.createdDate,
          primaryCategory: 'PROJECT',
          companyCode,
          projectCode,
          categoryCode,
          sequenceNumber,
          category: { connect: { id: categoryId } },
          project: { connect: { id: project.id } },
          orgUnit: { connect: { id: headquarters.id } },
          storageBox: { connect: { id: defaultBox.id } },
          storageLocation: `主档案室(A) / 1号密集柜(01) / 第1层 / 01盒(1层-01号盒)`,
        },
        create: {
          archiveNo: archive.archiveNo,
          title: archive.title,
          primaryCategory: 'PROJECT',
          companyCode,
          projectCode,
          categoryCode,
          sequenceNumber,
          createdDate: archive.createdDate,
          archiveDate: new Date(),
          securityLevel: 'INTERNAL',
          retentionPeriod: 'LONG_TERM',
          summary: `${archive.title} 原始资料。`,
          storageBox: { connect: { id: defaultBox.id } },
          storageLocation: `主档案室(A) / 1号密集柜(01) / 第1层 / 01盒(1层-01号盒)`,
          project: { connect: { id: project.id } },
          category: { connect: { id: categoryId } },
          orgUnit: { connect: { id: headquarters.id } },
        },
      });
    }),
  );

  const archiveMap = new Map(archives.map((archive) => [archive.archiveNo, archive.id]));

  await Promise.all(
    borrowSeeds.map((borrow) =>
      prisma.borrowRecord.upsert({
        where: { id: borrow.id },
        update: {
          status: borrow.status,
          plannedReturn: borrow.plannedReturn,
          actualReturn: borrow.actualReturn ?? null,
        },
        create: {
          id: borrow.id,
          archive: { connect: { id: archiveMap.get(borrow.archiveNo) ?? archives[0].id } },
          borrowerId: borrow.borrowerId,
          borrowerName: borrow.borrowerName,
          purpose: '资料借阅',
          borrowMethod: borrow.borrowMethod,
          plannedReturn: borrow.plannedReturn,
          actualReturn: borrow.actualReturn ?? null,
          status: borrow.status,
        },
      }),
    ),
  );

  logger.info('Database seed completed.');
}

main()
  .catch((error) => {
    logger.error({ error }, 'Seeding failed');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

