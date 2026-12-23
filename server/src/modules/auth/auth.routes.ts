import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { csrfProtection } from '../../middleware/csrf.js';
import {
  loginController,
  logoutController,
  meController,
  refreshController,
  registerController,
} from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', csrfProtection, registerController);
authRouter.post('/login', csrfProtection, loginController);
authRouter.get('/me', authenticate, meController);
authRouter.post('/refresh', csrfProtection, refreshController);
authRouter.post('/logout', csrfProtection, logoutController);
