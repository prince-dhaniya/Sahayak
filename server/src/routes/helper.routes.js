/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Helper Routes (src/routes/helper.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    GET  /            → Public  (browse worker directory)
 *    GET  /meta/cities → Public  (city list for filters)
 *    GET  /:id         → Public  (view single worker profile)
 *    POST /            → Protected: worker, admin (create helper profile)
 *    PATCH /:id        → Protected: worker, admin (update own profile)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import {
  getHelpers,
  getHelper,
  getCities,
  createHelper,
  updateHelper,
} from '../controller/helper.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateHelperValidator } from '../validator/helper.validator.js';

const router = Router();

// ─── Public routes (no auth) ────────────────────────────────
router.get('/', getHelpers);
router.get('/meta/cities', getCities);
router.get('/:id', getHelper);

// ─── Protected routes (auth + role check) ───────────────────
router.post('/', protect, authorize('worker', 'admin'), createHelper);
router.patch('/:id', protect, authorize('worker', 'admin'), updateHelperValidator, validate, updateHelper);

export default router;
