/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Request Model (src/models/request.model.js)
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';

const RequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    rawText: {
      type: String,
      required: [true, 'Please describe your problem'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },

    category: {
      type: String,
      default: 'general',
    },

    urgency: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },

    aiConfidence: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ['pending', 'matched', 'accepted', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },

    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },

    locality: {
      type: String,
      default: '',
    },

    matchedHelpers: [
      {
        helperId: { type: mongoose.Schema.Types.ObjectId, ref: 'Helper' },
        score: { type: Number },
        distance: { type: Number },
      },
    ],

    acceptedHelper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Helper',
      default: null,
    },

    // SOS / Emergency fields
    isSOS: {
      type: Boolean,
      default: false,
    },

    sosEscalationLevel: {
      type: Number,
      default: 0,
    },

    sosAlertedWorkers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Helper',
      },
    ],

    sosResolved: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

RequestSchema.index({ location: '2dsphere' });
RequestSchema.index({ status: 1, category: 1 });
RequestSchema.index({ userId: 1, createdAt: -1 });

export const Request = mongoose.model('Request', RequestSchema);
export default Request;

