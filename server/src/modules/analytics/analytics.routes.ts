import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import {
  getDistributionController,
  getOverviewController,
  getProductivityController,
} from './analytics.controller.js';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);
analyticsRouter.get('/overview', getOverviewController);
analyticsRouter.get('/productivity', getProductivityController);
analyticsRouter.get('/distribution', getDistributionController);
