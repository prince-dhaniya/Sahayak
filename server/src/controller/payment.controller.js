/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Payment Controller (src/controller/payment.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  Handles Razorpay Payment Gateway (Orders + HMAC verification)
 *  and Worker UPI QR Scanner generation.
 * ─────────────────────────────────────────────────────────────
 */

import Razorpay from 'razorpay';
import crypto from 'crypto';
import mongoose from 'mongoose';
import config from '../config/config.js';
import { Booking } from '../models/booking.model.js';
import { Helper } from '../models/helper.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { inMemoryBookings } from './booking.controller.js';

const getRazorpayInstance = () => {
  if (config.RAZORPAY_KEY_ID && config.RAZORPAY_KEY_SECRET) {
    return new Razorpay({
      key_id: config.RAZORPAY_KEY_ID,
      key_secret: config.RAZORPAY_KEY_SECRET,
    });
  }
  return null;
};

// Helper to find booking in MongoDB or in-memory store
const findBookingById = async (bookingId) => {
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(bookingId)) {
    const doc = await Booking.findById(bookingId);
    if (doc) return { booking: doc, isDb: true };
  }
  const mem = inMemoryBookings.find((b) => String(b._id) === String(bookingId));
  return mem ? { booking: mem, isDb: false } : { booking: null, isDb: false };
};

/**
 * Create a Razorpay order for a booking
 * POST /api/payments/create-order
 */
export const createOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;

  if (!bookingId) {
    return res.status(400).json({ success: false, message: 'bookingId is required' });
  }

  const { booking, isDb } = await findBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  // Ensure requester owns this booking (if DB booking)
  if (isDb && req.user?.role === 'requester') {
    const ownerId = String(booking.userId?._id || booking.userId);
    if (ownerId !== String(req.user._id || req.user.id)) {
      return res.status(403).json({ success: false, message: 'You can only pay for your own bookings' });
    }
  }

  if (booking.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, message: 'This booking is already paid' });
  }

  const amountInRupees = Number(booking.finalPrice || booking.agreedPrice || 350);
  const amountInPaise = Math.max(100, Math.round(amountInRupees * 100));

  const razorpay = getRazorpayInstance();

  if (razorpay) {
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `sahayak_${String(booking._id).slice(-12)}`,
      notes: {
        bookingId: String(booking._id),
      },
    });

    booking.razorpayOrderId = order.id;
    if (isDb) await booking.save();

    return res.status(200).json({
      success: true,
      mode: 'live',
      keyId: config.RAZORPAY_KEY_ID,
      order,
      amount: amountInRupees,
      bookingId: booking._id,
    });
  }

  // Demo / Test fallback when Razorpay keys are not set in .env
  const demoOrder = {
    id: `order_demo_${Date.now()}`,
    amount: amountInPaise,
    currency: 'INR',
    receipt: `sahayak_${String(booking._id).slice(-12)}`,
  };

  booking.razorpayOrderId = demoOrder.id;
  if (isDb) await booking.save();

  return res.status(200).json({
    success: true,
    mode: 'demo',
    keyId: 'rzp_test_demo',
    order: demoOrder,
    amount: amountInRupees,
    bookingId: booking._id,
  });
});

/**
 * Verify Razorpay payment signature & mark booking as Paid
 * POST /api/payments/verify
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    bookingId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod,
  } = req.body;

  if (!bookingId || !razorpay_order_id || !razorpay_payment_id) {
    return res.status(400).json({
      success: false,
      message: 'bookingId, razorpay_order_id, and razorpay_payment_id are required',
    });
  }

  // Verify HMAC SHA-256 signature in live/test Razorpay mode
  const isDemoOrder = String(razorpay_order_id).startsWith('order_demo_');
  if (!isDemoOrder && config.RAZORPAY_KEY_SECRET) {
    const expectedSignature = crypto
      .createHmac('sha256', config.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: Invalid signature',
      });
    }
  }

  const { booking, isDb } = await findBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  booking.paymentStatus = 'paid';
  booking.paymentMethod = paymentMethod || 'razorpay';
  booking.razorpayOrderId = razorpay_order_id;
  booking.razorpayPaymentId = razorpay_payment_id;
  booking.razorpaySignature = razorpay_signature || 'demo_verified';
  booking.paidAt = new Date();
  booking.finalPrice = booking.finalPrice || booking.agreedPrice;

  if (isDb) {
    await booking.save();
  }

  return res.status(200).json({
    success: true,
    message: 'Payment verified and recorded successfully!',
    booking,
  });
});

/**
 * Generate Worker UPI / Razorpay QR Scanner payload
 * GET /api/payments/worker-qr
 */
export const getWorkerQR = asyncHandler(async (req, res) => {
  const { amount, bookingId } = req.query;
  const userId = req.user._id || req.user.id;

  let helper = null;
  if (mongoose.connection.readyState === 1) {
    try {
      helper = await Helper.findOne({ userId });
    } catch (err) {
      console.warn('Error fetching helper for QR:', err.message);
    }
  }

  const workerName = req.user?.name || 'Sahayak Worker';
  const cleanPhone = (req.user?.phone || '').replace(/\D/g, '').slice(-10);
  const defaultUpi = cleanPhone
    ? `${cleanPhone}@okaxis`
    : `${workerName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'worker'}@sahayakupi`;

  const upiId = helper?.upiId || defaultUpi;
  const numericAmount = Number(amount) > 0 ? Number(amount) : 0;

  let upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(workerName)}&cu=INR`;
  if (numericAmount > 0) {
    upiUri += `&am=${numericAmount.toFixed(2)}`;
  }
  if (bookingId) {
    upiUri += `&tn=${encodeURIComponent(`Sahayak Booking ${String(bookingId).slice(-6)}`)}`;
  } else {
    upiUri += `&tn=${encodeURIComponent('Sahayak Service Payment')}`;
  }

  return res.status(200).json({
    success: true,
    upiId,
    workerName,
    amount: numericAmount,
    bookingId: bookingId || null,
    upiUri,
    isCustomUpi: Boolean(helper?.upiId),
  });
});

/**
 * Save / Update Worker's UPI ID for their Payment Scanner
 * PATCH /api/payments/upi
 */
export const updateWorkerUpi = asyncHandler(async (req, res) => {
  const { upiId } = req.body;
  const userId = req.user._id || req.user.id;

  if (!upiId || !upiId.includes('@')) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl)',
    });
  }

  const trimmedUpi = upiId.trim();

  if (mongoose.connection.readyState === 1) {
    try {
      await Helper.findOneAndUpdate(
        { userId },
        { upiId: trimmedUpi },
        { new: true }
      );
    } catch (err) {
      console.warn('Could not save UPI ID to DB:', err.message);
    }
  }

  return res.status(200).json({
    success: true,
    message: 'UPI ID saved for your payment scanner',
    upiId: trimmedUpi,
  });
});

export default {
  createOrder,
  verifyPayment,
  getWorkerQR,
  updateWorkerUpi,
};
