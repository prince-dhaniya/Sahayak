/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — AI Routes (src/routes/ai.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    POST /categorize  → Protected: any authenticated user
 *    GET  /categories   → Public (list available categories)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import { categorize, getCategories } from '../controller/ai.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/categorize', protect, categorize);
router.get('/categories', getCategories);

export default router;
