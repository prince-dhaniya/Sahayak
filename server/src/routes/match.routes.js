/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Match Routes (src/routes/match.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    POST /  → Protected: any authenticated user (find matching helpers)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import { findMatches } from '../controller/match.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', protect, findMatches);

export default router;
