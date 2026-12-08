/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Trust Score Model (src/models/trustScore.model.js)
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';

const TrustScoreSchema = new mongoose.Schema(
  {
    helperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Helper',
      required: true,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    components: {
      responseTimeFactor: { type: Number, default: 0 },
      completionRate: { type: Number, default: 0 },
      normalizedRating: { type: Number, default: 0 },
      weights: {
        responseTime: { type: Number, default: 20 },
        completion: { type: Number, default: 30 },
        rating: { type: Number, default: 40 },
        volume: { type: Number, default: 10 },
      },
    },

    rawInputs: {
      avgResponseTimeSeconds: { type: Number, default: 0 },
      jobsCompleted: { type: Number, default: 0 },
      jobsAccepted: { type: Number, default: 0 },
      avgRating: { type: Number, default: 0 },
    },

    calculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

TrustScoreSchema.index({ helperId: 1, calculatedAt: -1 });

export const TrustScore = mongoose.model('TrustScore', TrustScoreSchema);
export default TrustScore;

