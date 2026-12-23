import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { csrfProtection } from '../../middleware/csrf.js';
import {
  createCategoryController,
  deleteCategoryController,
  listCategoriesController,
  updateCategoryController,
} from './category.controller.js';

export const categoryRouter = Router();

categoryRouter.use(authenticate);
categoryRouter.get('/', listCategoriesController);
categoryRouter.post('/', csrfProtection, createCategoryController);
categoryRouter.patch('/:id', csrfProtection, updateCategoryController);
categoryRouter.delete('/:id', csrfProtection, deleteCategoryController);
