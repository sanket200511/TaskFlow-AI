import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { csrfProtection } from '../../middleware/csrf.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import {
  breakdownController,
  generateDescriptionController,
  prioritizeController,
  suggestionsController,
} from './ai.controller.js';

const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'AI rate limit exceeded. Please wait a minute before trying again.',
});

export const aiRouter = Router();

aiRouter.use(authenticate, aiRateLimiter);
aiRouter.post('/breakdown', csrfProtection, breakdownController);
aiRouter.post('/describe', csrfProtection, generateDescriptionController);
aiRouter.get('/prioritize', prioritizeController);
aiRouter.get('/suggestions', suggestionsController);
