export type DashboardTotals = {
  archiveTotal: number;
  recentArchives: number;
  borrowCount: number;
  overdueArchives: number;
  projectTotal: number;
  activeProjects: number;
  pendingBorrow: number;
  returnedThisMonth: number;
};

export type DashboardDistributionItem = {
  type: string;
  value: number;
};

export type DashboardTrendItem = {
  month: string;
  value: number;
};

export type DashboardGrowthItem = {
  month: string;
  value: number;
};

export type DashboardStatusItem = {
  status: string;
  value: number;
};

export type DashboardTopProjectItem = {
  name: string;
  value: number;
};

export type DashboardSummary = {
  totals: DashboardTotals;
  archiveDistribution: DashboardDistributionItem[];
  borrowTrend: DashboardTrendItem[];
  archiveGrowth: DashboardGrowthItem[];
  borrowStatusDistribution: DashboardStatusItem[];
  topProjects: DashboardTopProjectItem[];
};


