/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Auth Middleware (src/middleware/auth.middleware.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  1. protect (verifyJWT): Reads the JWT token from the
 *     Authorization header ("Bearer <token>"), decodes it to
 *     find the user ID, and attaches the user document to req.user.
 *  2. authorize: Restricts certain routes to specific roles
 *     (e.g., only 'worker' can edit worker profile).
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js';
import { fallbackUsers } from '../controller/auth.controller.js';

/**
 * Protect middleware: Ensures the user is logged in
 */
export const protect = async (req, res, next) => {
  try {
    let token = null;

    // 1. Get token from Authorization header (Bearer <token>)
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 2. If no token found, block access
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied: Please login first',
        code: 'NO_TOKEN',
      });
    }

    // 3. Verify the access token signature with secret key
    const secret = process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET || 'sahayak_jwt_secret_dev_key_2026';
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Access token expired',
          code: 'TOKEN_EXPIRED',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid access token. Please login again.',
        code: 'INVALID_TOKEN',
      });
    }

    // 4. Find user by ID in database (exclude password field)
    let user = null;
    if (mongoose.connection.readyState === 1) {
      try {
        user = await User.findById(decoded.id).select('-password');
      } catch (err) {
        // DB might be offline, fallback gracefully
      }
    }

    if (!user) {
      const foundInMem = fallbackUsers.find(
        (u) => String(u._id) === String(decoded.id) || String(u.id) === String(decoded.id)
      );
      user = foundInMem || {
        _id: decoded.id,
        id: decoded.id,
        role: 'requester',
        name: 'Citizen',
      };
    }

    // 5. Attach user object to request so controllers can use it
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please login again.',
    });
  }
};

export const verifyJWT = protect;

/**
 * Role-based access control (RBAC)
 * Example: router.patch('/profile', protect, authorize('worker'), updateProfile)
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: '${req.user?.role || 'Guest'}' is not allowed to access this route.`,
      });
    }
    next();
  };
};

export default { protect, verifyJWT, authorize };
