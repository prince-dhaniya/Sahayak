/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — User Model (src/models/user.model.js)
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: 'User',
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },

    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      select: false, // Never returned in queries by default
    },

    googleId: {
      type: String,
      default: '',
    },

    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },

    phone: {
      type: String,
      default: '',
      trim: true,
    },

    role: {
      type: String,
      enum: ['requester', 'worker', 'admin'],
      default: 'requester',
    },

    // Detailed address & onboarding profile
    address: {
      type: String,
      default: '',
      trim: true,
    },

    emergencyContact: {
      type: String,
      default: '',
      trim: true,
    },

    helpPreferences: {
      type: [String],
      default: [],
    },

    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    // Worker educational qualification / trade background (optional)
    qualification: {
      type: String,
      default: '',
      trim: true,
    },

    // Work Authority & Official Verification section (for Workers/Employers)
    workAuthority: {
      idType: {
        type: String,
        default: 'Trade License',
      },
      licenseNumber: {
        type: String,
        default: '',
        trim: true,
      },
      issuingAuthority: {
        type: String,
        default: 'Skill India / Municipal Board',
        trim: true,
      },
      verified: {
        type: Boolean,
        default: true,
      },
    },

    // GeoJSON Point — stores the user's current/last-known location
    // Format: { type: "Point", coordinates: [longitude, latitude] }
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

    city: {
      type: String,
      default: 'Lucknow',
      trim: true,
    },

    locality: {
      type: String,
      trim: true,
      default: '',
    },

    // Live presence tracking
    isOnline: {
      type: Boolean,
      default: false,
    },

    lastSeen: {
      type: Date,
      default: Date.now,
    },

    avatar: {
      type: String, // URL or path to profile image
      default: '',
    },

    // Refresh Token for secure session management
    refreshToken: {
      type: String,
      default: '',
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// ─── INDEX ───────────────────────────────────────────────────
UserSchema.index({ location: '2dsphere' });

// ─── PRE-SAVE HOOK: Hash password ──────────────────────────
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.refreshToken;
    return ret;
  },
});

export const User = mongoose.model('User', UserSchema);
export default User;

