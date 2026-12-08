import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import axios from 'axios';
import config from '../config/config.js';
import { User } from '../models/user.model.js';
import { Helper } from '../models/helper.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { fallbackHelpers } from './helper.controller.js';

// In-memory registered users store (strictly real accounts, demo accounts deleted)
export const fallbackUsers = [];

// Helper to create both Access Token (short-lived) and Refresh Token (long-lived)
export const generateTokens = (user) => {
  const userId = user._id || user.id || user;
  const role = user.role || 'requester';

  const accessSecret = process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET || 'sahayak_jwt_secret_dev_key_2026';
  const refreshSecret = process.env.REFRESH_TOKEN_SECRET || 'sahayak_refresh_token_dev_key_2026';

  const accessExpiresIn = process.env.ACCESS_TOKEN_EXPIRE || '15m';
  const refreshExpiresIn = process.env.REFRESH_TOKEN_EXPIRE || '7d';

  const accessToken = jwt.sign({ id: userId, role }, accessSecret, { expiresIn: accessExpiresIn });
  const refreshToken = jwt.sign(
    { id: userId, jti: crypto.randomUUID() },
    refreshSecret,
    { expiresIn: refreshExpiresIn }
  );

  return {
    accessToken,
    refreshToken,
    token: accessToken, // Backward compatibility alias
  };
};

/**
 * Register a new user (Requester or Worker)
 * POST /api/auth/register or /api/auth/signup
 */
export const registerUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    role,
    city,
    locality,
    location,
    categories,
    priceRange,
    bio,
    qualification,
  } = req.body;

  // Sane defaults for account creation
  const targetCity = (city && city.trim()) || 'Lucknow';
  const targetName = (name && name.trim()) || (email ? email.split('@')[0] : 'User');
  const targetPhone = phone ? phone.trim() : '';
  const targetLocality = locality ? locality.trim() : '';

  // 1. If MongoDB is online, save directly to database
  if (mongoose.connection.readyState === 1) {
    try {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists',
        });
      }

      const user = await User.create({
        name: targetName,
        email,
        password,
        phone: targetPhone,
        role: role || 'requester',
        city: targetCity,
        locality: targetLocality,
        qualification: (qualification || '').trim(),
        location: location || { type: 'Point', coordinates: [80.9462, 26.8467] },
        onboardingCompleted: false,
      });

      let helperProfile = null;
      if (role === 'worker') {
        helperProfile = await Helper.create({
          userId: user._id,
          categories: categories || ['general'],
          priceRange: priceRange || { min: 250, max: 500, unit: 'per visit' },
          bio: bio || '',
          qualification: (qualification || '').trim(),
          isVerified: true,
          trustScore: 50, // Base starting score before requester ratings
        });

        // Add to active registered workers
        fallbackHelpers.push(helperProfile);
      }

      const tokens = generateTokens(user);
      user.refreshToken = tokens.refreshToken;
      await user.save();

      return res.status(201).json({
        success: true,
        message: 'Account created successfully',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        token: tokens.accessToken,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          address: user.address,
          city: user.city,
          locality: user.locality,
          qualification: user.qualification || '',
          emergencyContact: user.emergencyContact,
          helpPreferences: user.helpPreferences,
          onboardingCompleted: false,
          workAuthority: user.workAuthority,
        },
        helperProfile,
      });
    } catch (err) {
      console.warn('MongoDB error in registerUser, using fallback store:', err.message);
    }
  }

  // 2. Fallback to in-memory store if DB is offline
  const existingMem = fallbackUsers.find((u) => u.email.toLowerCase() === (email || '').toLowerCase());
  if (existingMem) {
    return res.status(400).json({
      success: false,
      message: 'An account with this email already exists',
    });
  }

  const memId = '671' + Date.now().toString(16).padStart(21, '0').slice(-21);
  const newUser = {
    _id: memId,
    id: memId,
    name: targetName,
    email,
    password,
    phone: targetPhone,
    role: role || 'requester',
    city: targetCity,
    locality: targetLocality,
    qualification: (qualification || '').trim(),
    address: '',
    emergencyContact: '',
    helpPreferences: [],
    onboardingCompleted: false,
    workAuthority: null,
    isOnline: true,
  };
  const tokens = generateTokens(newUser);
  newUser.refreshToken = tokens.refreshToken;
  fallbackUsers.push(newUser);

  return res.status(201).json({
    success: true,
    message: 'Account created successfully',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    token: tokens.accessToken,
    user: newUser,
    helperProfile: null,
  });
});

export const signup = registerUser;
export const register = registerUser;

/**
 * Login existing user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // 1. Validate inputs
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide both email and password',
    });
  }

  // 2. If MongoDB is online, verify against DB
  if (mongoose.connection.readyState === 1) {
    try {
      const user = await User.findOne({ email }).select('+password');
      if (user) {
        const isMatch = await user.comparePassword(password);
        if (isMatch) {
          const tokens = generateTokens(user);
          user.refreshToken = tokens.refreshToken;
          user.isOnline = true;
          user.lastSeen = new Date();
          await user.save();

          let helperProfile = null;
          if (user.role === 'worker') {
            helperProfile = await Helper.findOne({ userId: user._id });
          }

          return res.status(200).json({
            success: true,
            message: 'Login successful',
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            token: tokens.accessToken,
            user: {
              id: user._id,
              _id: user._id,
              name: user.name,
              email: user.email,
              role: user.role,
              phone: user.phone,
              address: user.address,
              city: user.city,
              locality: user.locality,
              qualification: user.qualification || '',
              emergencyContact: user.emergencyContact,
              helpPreferences: user.helpPreferences,
              onboardingCompleted: user.onboardingCompleted ?? true,
              workAuthority: user.workAuthority,
              isOnline: user.isOnline,
            },
            helperProfile,
          });
        }
      }
    } catch (err) {
      console.warn('MongoDB error in login, using fallback store:', err.message);
    }
  }

  // 3. Fallback to registered in-memory users
  const found = fallbackUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!found) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  if (found.password && found.password !== password) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  found.isOnline = true;
  const tokens = generateTokens(found);
  found.refreshToken = tokens.refreshToken;

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    token: tokens.accessToken,
    user: found,
    helperProfile: null,
  });
});

/**
 * Get profile of current logged-in user
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const user = await User.findById(req.user._id);
      if (user) {
        let helperProfile = null;
        if (user.role === 'worker') {
          helperProfile = await Helper.findOne({ userId: user._id });
        }
        return res.status(200).json({ success: true, user, helperProfile });
      }
    } catch (err) {
      console.warn('MongoDB error in getMe:', err.message);
    }
  }

  const userIdStr = String(req.user?._id || req.user?.id);
  const found = fallbackUsers.find((u) => String(u._id) === userIdStr || String(u.id) === userIdStr) || fallbackUsers[0];
  return res.status(200).json({
    success: true,
    user: found,
    helperProfile: null,
  });
});

/**
 * Update user's GPS coordinates
 * PATCH /api/auth/location
 */
export const updateLocation = asyncHandler(async (req, res) => {
  const { lat, lng, city, locality } = req.body;

  const updateData = {};

  if (lat !== undefined && lng !== undefined) {
    updateData.location = {
      type: 'Point',
      coordinates: [parseFloat(lng), parseFloat(lat)],
    };
  }

  if (city) {
    updateData.city = city.trim();
  }

  if (locality !== undefined) {
    updateData.locality = locality.trim();
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true });
      if (user) {
        return res.status(200).json({
          success: true,
          message: 'Location updated successfully',
          user,
        });
      }
    } catch (err) {
      console.warn('MongoDB error in updateLocation:', err.message);
    }
  }

  const userIdStr = String(req.user?._id || req.user?.id);
  const found = fallbackUsers.find((u) => String(u._id) === userIdStr || String(u.id) === userIdStr);
  if (found) {
    Object.assign(found, updateData);
  }

  return res.status(200).json({
    success: true,
    message: 'Location updated successfully',
    user: found || req.user,
  });
});

/**
 * Refresh access token using a valid refresh token
 * POST /api/auth/refresh-token or /api/auth/refresh
 */
export const refreshTokenHandler = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.body.refreshToken ||
    req.headers['x-refresh-token'] ||
    req.query.refreshToken;

  if (!incomingRefreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Refresh token is required',
      code: 'NO_REFRESH_TOKEN',
    });
  }

  const refreshSecret = process.env.REFRESH_TOKEN_SECRET || 'sahayak_refresh_token_dev_key_2026';

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, refreshSecret);
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired refresh token. Please login again.',
      code: 'REFRESH_TOKEN_EXPIRED',
    });
  }

  let user = null;
  if (mongoose.connection.readyState === 1) {
    try {
      user = await User.findById(decoded.id).select('+refreshToken');
    } catch (dbErr) {
      // fallback
    }
  }

  if (!user) {
    user = fallbackUsers.find(
      (u) => String(u._id) === String(decoded.id) || String(u.id) === String(decoded.id)
    );
  }

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User account not found',
      code: 'USER_NOT_FOUND',
    });
  }

  // Generate new token pair (Automatic Token Rotation)
  const tokens = generateTokens(user);

  // Update stored refresh token in DB or in-memory
  if (user.save) {
    user.refreshToken = tokens.refreshToken;
    await user.save();
  } else {
    user.refreshToken = tokens.refreshToken;
  }

  return res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    token: tokens.accessToken,
  });
});

/**
 * Logout current user
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.user?.id;
  if (userId && mongoose.connection.readyState === 1) {
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        refreshToken: '',
        lastSeen: new Date(),
      });
    } catch (e) {
      // Ignore offline
    }
  }

  const userIdStr = String(userId);
  const found = fallbackUsers.find((u) => String(u._id) === userIdStr || String(u.id) === userIdStr);
  if (found) {
    found.isOnline = false;
    found.refreshToken = '';
  }

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * Complete role-specific onboarding & generate Work Authority credentials
 * PATCH /api/auth/onboard
 */
export const completeOnboarding = asyncHandler(async (req, res) => {
  const {
    role,
    name,
    phone,
    address,
    city,
    locality,
    emergencyContact,
    helpPreferences,
    categories,
    priceRange,
    bio,
    experienceYears,
    occupation,
    qualification,
  } = req.body;

  if (!role || !['requester', 'worker'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Please choose your role: requester or worker',
    });
  }

  const updateData = {
    role,
    onboardingCompleted: true,
  };

  if (name && name.trim()) updateData.name = name.trim();
  if (phone !== undefined) updateData.phone = (phone || '').trim();
  if (address !== undefined) updateData.address = (address || '').trim();
  if (city && city.trim()) updateData.city = city.trim();
  if (locality !== undefined) updateData.locality = (locality || '').trim();
  if (qualification !== undefined) updateData.qualification = (qualification || '').trim();
  if (emergencyContact !== undefined) updateData.emergencyContact = (emergencyContact || '').trim();
  if (helpPreferences) updateData.helpPreferences = helpPreferences;

  // Preserve existing Work Authority license number if same role, otherwise generate one
  const existingAuth = req.user?.workAuthority;
  const sameRole = req.user?.role === role && existingAuth?.licenseNumber;
  if (role === 'worker') {
    updateData.workAuthority = {
      idType: 'Trade License',
      licenseNumber: sameRole
        ? existingAuth.licenseNumber
        : `SAH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      issuingAuthority: 'Sahayak Verified / Skill India',
      verified: true,
    };
  } else {
    updateData.workAuthority = {
      idType: 'Civic Safety ID',
      licenseNumber: sameRole
        ? existingAuth.licenseNumber
        : `SAH-REQ-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      issuingAuthority: 'Sahayak Civic Safety Network',
      verified: true,
    };
  }

  // Helper sync object for Directory
  const syncToDirectory = (userDoc, helperDoc) => {
    if (role !== 'worker') return;
    const workerUserId = userDoc._id || userDoc.id;
    const existingIdx = fallbackHelpers.findIndex(
      (h) => String(h.userId?._id || h.userId?.id || h.userId) === String(workerUserId)
    );

    const helperItem = {
      _id: helperDoc?._id || `wk_${Date.now()}`,
      userId: {
        _id: workerUserId,
        id: workerUserId,
        name: userDoc.name,
        phone: userDoc.phone,
        city: userDoc.city,
        locality: userDoc.locality,
        address: userDoc.address,
        qualification: userDoc.qualification || '',
        workAuthority: userDoc.workAuthority,
        isOnline: true,
      },
      categories: categories || [occupation || 'general'],
      priceRange: priceRange || { min: 250, max: 500, unit: 'per visit' },
      bio: bio || '',
      experienceYears: Number(experienceYears) || 0,
      qualification: userDoc.qualification || (qualification || '').trim(),
      trustScore: existingIdx >= 0 && fallbackHelpers[existingIdx].trustScore ? fallbackHelpers[existingIdx].trustScore : 50,
      workAuthority: userDoc.workAuthority,
      isVerified: true,
    };

    if (existingIdx >= 0) {
      fallbackHelpers[existingIdx] = helperItem;
    } else {
      fallbackHelpers.push(helperItem);
    }
  };

  // 1. If MongoDB is online
  if (mongoose.connection.readyState === 1) {
    try {
      const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true });
      if (user) {
        let helperProfile = null;
        if (role === 'worker') {
          const existingHelper = await Helper.findOne({ userId: user._id });
          if (existingHelper) {
            if (categories) existingHelper.categories = categories;
            if (priceRange) existingHelper.priceRange = priceRange;
            if (bio !== undefined) existingHelper.bio = bio || '';
            if (experienceYears !== undefined) existingHelper.experienceYears = Number(experienceYears) || 0;
            if (qualification !== undefined) existingHelper.qualification = (qualification || '').trim();
            existingHelper.isVerified = true;
            // Preserve trust score earned from requester ratings (default to 50 if new)
            existingHelper.trustScore = existingHelper.trustScore || 50;
            existingHelper.workAuthority = {
              idType: 'Trade License',
              licenseNumber: user.workAuthority?.licenseNumber || '',
              issuingAuthority: 'Sahayak Verified / Skill India',
              isVerified: true,
              verifiedAt: new Date(),
            };
            await existingHelper.save();
            helperProfile = existingHelper;
          } else {
            helperProfile = await Helper.create({
              userId: user._id,
              categories: categories || [occupation || 'general'],
              priceRange: priceRange || { min: 250, max: 500, unit: 'per visit' },
              bio: bio || '',
              experienceYears: Number(experienceYears) || 0,
              qualification: (qualification || '').trim(),
              isVerified: true,
              trustScore: 50, // Base starting score for new worker (earned via requester ratings)
              workAuthority: {
                idType: 'Trade License',
                licenseNumber: user.workAuthority?.licenseNumber || '',
                issuingAuthority: 'Sahayak Verified / Skill India',
                isVerified: true,
                verifiedAt: new Date(),
              },
            });
          }

          syncToDirectory(user, helperProfile);
        }

        return res.status(200).json({
          success: true,
          message: 'Onboarding completed successfully!',
          user: {
            id: user._id,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            address: user.address,
            city: user.city,
            locality: user.locality,
            qualification: user.qualification || '',
            emergencyContact: user.emergencyContact,
            helpPreferences: user.helpPreferences,
            onboardingCompleted: true,
            workAuthority: user.workAuthority,
            isOnline: user.isOnline,
          },
          helperProfile,
        });
      }
    } catch (err) {
      console.warn('MongoDB error in completeOnboarding, using fallback store:', err.message);
    }
  }

  // 2. Fallback to in-memory store
  const userIdStr = String(req.user?._id || req.user?.id);
  let memUser = fallbackUsers.find((u) => String(u._id) === userIdStr || String(u.id) === userIdStr);
  if (!memUser) {
    memUser = {
      _id: userIdStr,
      id: userIdStr,
      name: updateData.name || req.user?.name || 'User',
      email: req.user?.email || 'user@sahayak.local',
      ...updateData,
    };
    fallbackUsers.push(memUser);
  } else {
    Object.assign(memUser, updateData);
  }

  if (role === 'worker') {
    syncToDirectory(memUser, null);
  }

  return res.status(200).json({
    success: true,
    message: 'Onboarding completed successfully!',
    user: memUser,
    helperProfile: null,
  });
});

/**
 * Get Google OAuth Client ID status for frontend
 * GET /api/auth/google/config
 */
export const getGoogleConfig = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    clientId: config.GOOGLE_CLIENT_ID || '',
    configured: Boolean(config.GOOGLE_CLIENT_ID),
  });
});

/**
 * Login / Register with Google OAuth & store user in database
 * POST /api/auth/google
 */
export const googleAuth = asyncHandler(async (req, res) => {
  const { credential, accessToken: googleAccessToken, demoUser } = req.body;

  let googleProfile = null;

  // 1. Verify Google ID Token (from Google Identity Services)
  if (credential) {
    try {
      const tokenRes = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
        params: { id_token: credential },
        timeout: 5000,
      });
      const payload = tokenRes.data;
      if (config.GOOGLE_CLIENT_ID && payload.aud !== config.GOOGLE_CLIENT_ID) {
        return res.status(401).json({
          success: false,
          message: 'Google token audience mismatch',
        });
      }
      if (!payload.email) {
        return res.status(400).json({
          success: false,
          message: 'Google account email not available',
        });
      }
      googleProfile = {
        googleId: payload.sub,
        email: payload.email.toLowerCase().trim(),
        name: payload.name || payload.email.split('@')[0],
        picture: payload.picture || '',
      };
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google credential',
      });
    }
  } else if (googleAccessToken) {
    // 2. Verify Google OAuth2 Access Token
    try {
      const userInfoRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${googleAccessToken}` },
        timeout: 5000,
      });
      const payload = userInfoRes.data;
      if (!payload.email) {
        return res.status(400).json({
          success: false,
          message: 'Google account email not available',
        });
      }
      googleProfile = {
        googleId: payload.sub,
        email: payload.email.toLowerCase().trim(),
        name: payload.name || payload.email.split('@')[0],
        picture: payload.picture || '',
      };
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Google access token',
      });
    }
  } else if (!config.GOOGLE_CLIENT_ID && demoUser?.email) {
    // 3. Local Dev Fallback ONLY when GOOGLE_CLIENT_ID is not configured in .env
    const cleanEmail = String(demoUser.email).toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Google email address',
      });
    }
    googleProfile = {
      googleId: `google_dev_${crypto.createHash('md5').update(cleanEmail).digest('hex').slice(0, 16)}`,
      email: cleanEmail,
      name: (demoUser.name && demoUser.name.trim()) || cleanEmail.split('@')[0],
      picture: demoUser.picture || '',
    };
  } else {
    return res.status(400).json({
      success: false,
      message: 'Google authentication token is required',
    });
  }

  // 4. Store or update Google user in MongoDB
  if (mongoose.connection.readyState === 1) {
    try {
      let user = await User.findOne({
        $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
      });

      if (user) {
        user.googleId = user.googleId || googleProfile.googleId;
        user.authProvider = user.authProvider === 'local' ? 'both' : (user.authProvider || 'google');
        if (googleProfile.picture && !user.avatar) user.avatar = googleProfile.picture;
        if (googleProfile.name && (!user.name || user.name === 'User')) user.name = googleProfile.name;
        user.isOnline = true;
        user.lastSeen = new Date();
      } else {
        user = await User.create({
          name: googleProfile.name,
          email: googleProfile.email,
          googleId: googleProfile.googleId,
          authProvider: 'google',
          avatar: googleProfile.picture,
          role: 'requester',
          onboardingCompleted: false,
          isOnline: true,
          lastSeen: new Date(),
        });
      }

      const tokens = generateTokens(user);
      user.refreshToken = tokens.refreshToken;
      await user.save();

      let helperProfile = null;
      if (user.role === 'worker') {
        helperProfile = await Helper.findOne({ userId: user._id });
      }

      return res.status(200).json({
        success: true,
        message: 'Google login successful',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        token: tokens.accessToken,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          address: user.address,
          city: user.city,
          locality: user.locality,
          qualification: user.qualification || '',
          emergencyContact: user.emergencyContact,
          helpPreferences: user.helpPreferences,
          onboardingCompleted: user.onboardingCompleted ?? false,
          workAuthority: user.workAuthority,
          avatar: user.avatar || '',
          authProvider: user.authProvider,
          isOnline: user.isOnline,
        },
        helperProfile,
      });
    } catch (err) {
      console.warn('MongoDB error in googleAuth, using fallback store:', err.message);
    }
  }

  // 5. In-memory fallback if DB is offline
  let memUser = fallbackUsers.find(
    (u) => u.email.toLowerCase() === googleProfile.email || u.googleId === googleProfile.googleId
  );

  if (!memUser) {
    const memId = '671' + Date.now().toString(16).padStart(21, '0').slice(-21);
    memUser = {
      _id: memId,
      id: memId,
      name: googleProfile.name,
      email: googleProfile.email,
      googleId: googleProfile.googleId,
      authProvider: 'google',
      avatar: googleProfile.picture,
      phone: '',
      role: 'requester',
      city: 'Lucknow',
      locality: '',
      qualification: '',
      address: '',
      emergencyContact: '',
      helpPreferences: [],
      onboardingCompleted: false,
      workAuthority: null,
      isOnline: true,
    };
    fallbackUsers.push(memUser);
  } else {
    memUser.isOnline = true;
    memUser.googleId = memUser.googleId || googleProfile.googleId;
  }

  const tokens = generateTokens(memUser);
  memUser.refreshToken = tokens.refreshToken;

  return res.status(200).json({
    success: true,
    message: 'Google login successful',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    token: tokens.accessToken,
    user: memUser,
    helperProfile: null,
  });
});

export default {
  registerUser,
  signup,
  register,
  login,
  googleAuth,
  getGoogleConfig,
  getMe,
  updateLocation,
  logout,
  completeOnboarding,
  fallbackUsers,
};
