/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Request Routes (src/routes/request.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    POST   /      → Protected: requester       (create a help request)
 *    GET    /      → Protected: any role         (list requests)
 *    GET    /:id   → Protected: any role         (view single request)
 *    PATCH  /:id   → Protected: requester, admin (update own request)
 *    DELETE /:id   → Protected: requester, admin (cancel own request)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import {
  createRequest,
  getRequests,
  getRequest,
  updateRequest,
  deleteRequest,
} from '../controller/request.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// All request routes require authentication
router
  .route('/')
  .post(protect, authorize('requester', 'admin'), createRequest)
  .get(protect, getRequests);

router
  .route('/:id')
  .get(protect, getRequest)
  .patch(protect, authorize('requester', 'admin'), updateRequest)
  .delete(protect, authorize('requester', 'admin'), deleteRequest);

export default router;
