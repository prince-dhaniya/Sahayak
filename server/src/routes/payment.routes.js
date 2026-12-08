/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Payment Routes (src/routes/payment.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    POST  /create-order → Protected: requester, admin
 *    POST  /verify       → Protected: requester, admin
 *    GET   /worker-qr    → Protected: worker, admin
 *    PATCH /upi          → Protected: worker, admin
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import {
  createOrder,
  verifyPayment,
  getWorkerQR,
  updateWorkerUpi,
} from '../controller/payment.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/create-order', protect, authorize('requester', 'admin'), createOrder);
router.post('/verify', protect, authorize('requester', 'admin'), verifyPayment);
router.get('/worker-qr', protect, authorize('worker', 'admin'), getWorkerQR);
router.patch('/upi', protect, authorize('worker', 'admin'), updateWorkerUpi);

export default router;
