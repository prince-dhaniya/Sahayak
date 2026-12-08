

import mongoose from 'mongoose';

const BookingSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      default: null,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    helperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Helper',
      required: true,
    },

    type: {
      type: String,
      enum: ['instant', 'scheduled'],
      default: 'instant',
    },

    scheduledAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ['confirmed', 'in_progress', 'completed', 'cancelled', 'disputed'],
      default: 'confirmed',
    },

    agreedPrice: {
      type: Number,
      required: [true, 'Agreed price is required'],
      min: 0,
    },

    finalPrice: {
      type: Number,
      default: 0,
    },

    commissionRate: {
      type: Number,
      default: 0.12,
      min: 0,
      max: 1,
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },

    review: {
      type: String,
      maxlength: [500, 'Review cannot exceed 500 characters'],
      default: '',
    },

    priceMismatchReported: {
      type: Boolean,
      default: false,
    },

    priceMismatchNote: {
      type: String,
      default: '',
    },

    completedAt: {
      type: Date,
      default: null,
    },

    isSOS: {
      type: Boolean,
      default: false,
    },

    sosConvenienceFee: {
      type: Number,
      default: 0,
    },

    // Razorpay & UPI Payment tracking
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },

    paymentMethod: {
      type: String,
      enum: ['razorpay', 'upi_qr', 'cash', ''],
      default: '',
    },

    razorpayOrderId: {
      type: String,
      default: '',
    },

    razorpayPaymentId: {
      type: String,
      default: '',
    },

    razorpaySignature: {
      type: String,
      default: '',
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

BookingSchema.index({ userId: 1, status: 1 });
BookingSchema.index({ helperId: 1, status: 1 });
BookingSchema.index({ createdAt: -1 });

export const Booking = mongoose.model('Booking', BookingSchema);
export default Booking;

