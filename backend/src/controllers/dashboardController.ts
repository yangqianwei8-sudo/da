import type { Request, Response } from 'express';
import * as dashboardService from '../services/dashboardService.js';

export const getSummary = async (_req: Request, res: Response) => {
  const summary = await dashboardService.getDashboardSummary();
  res.json(summary);
};


