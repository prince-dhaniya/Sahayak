/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Trust Score Routes (src/routes/trustScore.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    GET /:helperId  → Public (view trust score history)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import { getTrustHistory } from '../controller/trustScore.controller.js';

const router = Router();

// Trust score is public — requesters check worker trust before booking
router.get('/:helperId', getTrustHistory);

export default router;
