import { prisma } from '../lib/prisma.js';
import { logger } from '../utils/logger.js';

type ArchiveDistributionItem = {
  type: string;
  value: number;
};

type BorrowTrendItem = {
  month: string;
  value: number;
};

type ArchiveGrowthItem = {
  month: string;
  value: number;
};

type BorrowStatusItem = {
  status: string;
  value: number;
};

type TopProjectItem = {
  name: string;
  value: number;
};

export type DashboardSummary = {
  totals: {
    archiveTotal: number;
    recentArchives: number;
    borrowCount: number;
    overdueArchives: number;
    projectTotal: number;
    activeProjects: number;
    pendingBorrow: number;
    returnedThisMonth: number;
  };
  archiveDistribution: ArchiveDistributionItem[];
  borrowTrend: BorrowTrendItem[];
  archiveGrowth: ArchiveGrowthItem[];
  borrowStatusDistribution: BorrowStatusItem[];
  topProjects: TopProjectItem[];
};

const safeCount = async (fn: () => Promise<number>) => {
  try {
    return await fn();
  } catch (error) {
    logger.error({ error }, 'Dashboard count query failed');
    return 0;
  }
};

const safeGroup = async <T>(fn: () => Promise<T>, fallback: T) => {
  try {
    return await fn();
  } catch (error) {
    logger.error({ error }, 'Dashboard aggregate query failed');
    return fallback;
  }
};

export const getDashboardSummary = async (): Promise<DashboardSummary> => {
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    archiveTotal,
    recentArchives,
    borrowCount,
    overdueArchives,
    projectTotal,
    activeProjects,
    pendingBorrow,
    returnedThisMonth,
  ] = await Promise.all([
    safeCount(() => prisma.archive.count()),
    safeCount(() =>
      prisma.archive.count({
        where: {
          archiveDate: {
            gte: last30Days,
          },
        },
      }),
    ),
    safeCount(() => prisma.borrowRecord.count()),
    safeCount(() =>
      prisma.borrowRecord.count({
        where: {
          status: 'OVERDUE',
        },
      }),
    ),
    safeCount(() => prisma.project.count()),
    safeCount(() =>
      prisma.project.count({
        where: {
          status: {
            notIn: ['ARCHIVED'],
          },
        },
      }),
    ),
    safeCount(() =>
      prisma.borrowRecord.count({
        where: {
          status: 'PENDING',
        },
      }),
    ),
    safeCount(() =>
      prisma.borrowRecord.count({
        where: {
          status: 'RETURNED',
          actualReturn: {
            gte: startOfMonth,
          },
        },
      }),
    ),
  ]);

  const [distributionGroup, categories] = await Promise.all([
    safeGroup(
      () =>
        prisma.archive.groupBy({
          by: ['categoryId'],
          _count: {
            id: true,
          },
          orderBy: {
            _count: {
              id: 'desc',
            },
          },
        }),
      [] as Awaited<ReturnType<typeof prisma.archive.groupBy>>,
    ),
    safeGroup(
      () =>
        prisma.archiveCategory.findMany({
          select: {
            id: true,
            name: true,
          },
        }),
      [] as Awaited<ReturnType<typeof prisma.archiveCategory.findMany>>,
    ),
  ]);
  const categoryNameMap = new Map(categories.map((item) => [item.id, item.name]));

  const archiveDistribution: ArchiveDistributionItem[] = distributionGroup.map((item) => {
    if (!item.categoryId) {
      return {
        type: '未分类',
      value: item._count.id,
      };
    }
    return {
      type: categoryNameMap.get(item.categoryId) ?? '未分类',
    value: item._count.id,
    };
  });

  const borrowTrendRaw = await safeGroup(
    () =>
      prisma.$queryRaw<{ month: string | null; count: bigint | number | null }[]>`
        SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month,
               COUNT(*)::int AS count
        FROM "BorrowRecord"
        WHERE "createdAt" >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
        GROUP BY month
        ORDER BY month;
      `,
    [] as { month: string | null; count: bigint | number | null }[],
  );

  const borrowTrend: BorrowTrendItem[] = borrowTrendRaw.map((row) => ({
    month: row.month ?? '未知',
    value: Number(row.count ?? 0),
  }));

  const archiveGrowthRaw = await safeGroup(
    () =>
      prisma.$queryRaw<{ month: string | null; count: bigint | number | null }[]>`
        SELECT to_char(date_trunc('month', "createdDate"), 'YYYY-MM') AS month,
               COUNT(*)::int AS count
        FROM "Archive"
        WHERE "createdDate" >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
        GROUP BY month
        ORDER BY month;
      `,
    [] as { month: string | null; count: bigint | number | null }[],
  );

  const archiveGrowth: ArchiveGrowthItem[] = archiveGrowthRaw.map((row) => ({
    month: row.month ?? '未知',
    value: Number(row.count ?? 0),
  }));

  const borrowStatusGroup = await safeGroup(
    () =>
      prisma.borrowRecord.groupBy({
        by: ['status'],
        _count: {
          _all: true,
        },
      }),
    [] as Awaited<ReturnType<typeof prisma.borrowRecord.groupBy>>,
  );

  const borrowStatusDistribution: BorrowStatusItem[] = borrowStatusGroup.map((item) => ({
    status: item.status,
    value: item._count._all,
  }));

  const topProjectGroup = await safeGroup(
    () =>
      prisma.archive.groupBy({
        by: ['projectId'],
        _count: {
          id: true,
        },
        where: {
          projectId: {
            not: null,
          },
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 5,
      }),
    [] as Awaited<ReturnType<typeof prisma.archive.groupBy>>,
  );

  const projectIds = topProjectGroup.map((item) => item.projectId).filter(Boolean) as string[];

  const projects = await safeGroup(
    () =>
      prisma.project.findMany({
        where: {
          id: {
            in: projectIds,
          },
        },
        select: {
          id: true,
          name: true,
        },
      }),
    [] as Awaited<ReturnType<typeof prisma.project.findMany>>,
  );

  const projectNameMap = new Map(projects.map((item) => [item.id, item.name]));

  const topProjects: TopProjectItem[] = topProjectGroup.map((item) => ({
    name: item.projectId ? projectNameMap.get(item.projectId) ?? '未关联项目' : '未关联项目',
    value: item._count.id,
  }));

  return {
    totals: {
      archiveTotal,
      recentArchives,
      borrowCount,
      overdueArchives,
      projectTotal,
      activeProjects,
      pendingBorrow,
      returnedThisMonth,
    },
    archiveDistribution,
    borrowTrend,
    archiveGrowth,
    borrowStatusDistribution,
    topProjects,
  };
};


