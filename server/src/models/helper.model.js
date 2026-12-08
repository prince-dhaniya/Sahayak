/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Helper Model (src/models/helper.model.js)
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';

const HelperSchema = new mongoose.Schema(
  {
    // Reference to the base User document
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    // Service categories this worker offers
    categories: {
      type: [String],
      required: [true, 'At least one service category is required'],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one category must be specified',
      },
    },

    // Transparent pricing shown before booking
    priceRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      unit: { type: String, default: 'per visit' },
    },

    // Verification & featured status
    isVerified: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },

    // Performance metrics
    avgResponseTime: { type: Number, default: 0 }, // in minutes
    jobsCompleted: { type: Number, default: 0 },
    jobsAccepted: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    ratingSum: { type: Number, default: 0 },

    // Computed trust score (0–100)
    trustScore: { type: Number, default: 50, min: 0, max: 100 },

    // Worker bio
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },

    // Availability schedule
    availability: {
      days: {
        type: [String],
        default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      },
      startTime: { type: String, default: '08:00' },
      endTime: { type: String, default: '20:00' },
    },

    // Experience in years
    experienceYears: { type: Number, default: 0 },

    // Educational qualification / trade certificate (optional)
    qualification: { type: String, default: '', trim: true },

    // Accepts volunteer requests
    acceptsVolunteer: { type: Boolean, default: false },

    // Worker UPI ID for QR Payment Scanner
    upiId: { type: String, default: '', trim: true },

    // Work Authority & Official Verification
    workAuthority: {
      idType: { type: String, default: 'Trade License' },
      licenseNumber: { type: String, default: '', trim: true },
      issuingAuthority: { type: String, default: 'Skill India / Municipal Board', trim: true },
      isVerified: { type: Boolean, default: true },
      verifiedAt: { type: Date, default: Date.now },
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for average rating
HelperSchema.virtual('avgRating').get(function () {
  if (this.totalRatings === 0) return 0;
  return Math.round((this.ratingSum / this.totalRatings) * 10) / 10;
});

// Ensure virtuals are included in JSON/Object conversions
HelperSchema.set('toJSON', { virtuals: true });
HelperSchema.set('toObject', { virtuals: true });

HelperSchema.index({ categories: 1 });
HelperSchema.index({ trustScore: -1 });

export const Helper = mongoose.model('Helper', HelperSchema);
export default Helper;

