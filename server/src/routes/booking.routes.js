/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Booking Routes (src/routes/booking.routes.js)
 * ─────────────────────────────────────────────────────────────
 *  RBAC:
 *    POST   /                  → Protected: requester        (create a booking)
 *    GET    /                  → Protected: any role          (list own bookings)
 *    PATCH  /:id/accept        → Protected: worker            (accept a booking)
 *    PATCH  /:id/complete      → Protected: worker            (mark booking done)
 *    PATCH  /:id/rate          → Protected: requester         (rate a completed booking)
 *    POST   /:id/report-price  → Protected: requester         (report price mismatch)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import {
  createBooking,
  acceptBooking,
  completeBooking,
  rateBooking,
  reportPriceMismatch,
  getBookings,
  getWorkerAnalytics,
} from '../controller/booking.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// ─── Protected routes ───────────────────────────────────────
router.get('/worker/analytics', protect, authorize('worker', 'admin'), getWorkerAnalytics);

router.post('/', protect, authorize('requester', 'admin'), createBooking);
router.get('/', protect, getBookings);

router.patch('/:id/accept', protect, authorize('worker', 'admin'), acceptBooking);
router.patch('/:id/complete', protect, authorize('worker', 'admin'), completeBooking);
router.patch('/:id/rate', protect, authorize('requester', 'admin'), rateBooking);
router.post('/:id/report-price', protect, authorize('requester', 'admin'), reportPriceMismatch);

export default router;
