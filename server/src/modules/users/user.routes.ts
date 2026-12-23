import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { csrfProtection } from '../../middleware/csrf.js';
import { getMeController, updateMeController } from './user.controller.js';

export const userRouter = Router();

userRouter.get('/me', authenticate, getMeController);
userRouter.patch('/me', csrfProtection, authenticate, updateMeController);
