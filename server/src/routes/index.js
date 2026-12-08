/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Central Router (src/routes/index.js)
 * ─────────────────────────────────────────────────────────────
 */

import { Router } from 'express';
import authRoutes from './auth.routes.js';
import helperRoutes from './helper.routes.js';
import requestRoutes from './request.routes.js';
import bookingRoutes from './booking.routes.js';
import matchRoutes from './match.routes.js';
import trustScoreRoutes from './trustScore.routes.js';
import aiRoutes from './ai.routes.js';
import paymentRoutes from './payment.routes.js';

const router = Router();

// Mount all feature routes
router.use('/auth', authRoutes);
router.use('/helpers', helperRoutes);
router.use('/requests', requestRoutes);
router.use('/bookings', bookingRoutes);
router.use('/match', matchRoutes);
router.use('/trust', trustScoreRoutes);
router.use('/ai', aiRoutes);
router.use('/payments', paymentRoutes);

export default router;

