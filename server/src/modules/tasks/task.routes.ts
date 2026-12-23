import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { csrfProtection } from '../../middleware/csrf.js';
import {
  createTaskController,
  deleteTaskController,
  getTaskController,
  listTasksController,
  updateTaskController,
} from './task.controller.js';

export const taskRouter = Router();

taskRouter.use(authenticate);
taskRouter.get('/', listTasksController);
taskRouter.get('/:id', getTaskController);
taskRouter.post('/', csrfProtection, createTaskController);
taskRouter.patch('/:id', csrfProtection, updateTaskController);
taskRouter.delete('/:id', csrfProtection, deleteTaskController);
