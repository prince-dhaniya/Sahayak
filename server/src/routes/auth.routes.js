import { Router } from 'express';
import {
  registerUser,
  login,
  googleAuth,
  getGoogleConfig,
  getMe,
  updateLocation,
  logout,
  completeOnboarding,
  refreshTokenHandler,
} from '../controller/auth.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  registerValidator,
  loginValidator,
  updateLocationValidator,
} from '../validator/auth.validator.js';

const router = Router();

// Register / Signup (aliases for convenience)
router.post('/register', registerValidator, validate, registerUser);
router.post('/signup', registerValidator, validate, registerUser);

// Login & Google OAuth
router.post('/login', loginValidator, validate, login);
router.get('/google/config', getGoogleConfig);
router.post('/google', googleAuth);

// Refresh Access Token
router.post('/refresh-token', refreshTokenHandler);
router.post('/refresh', refreshTokenHandler);

// Protected routes
router.get('/me', verifyJWT, getMe);
router.patch('/location', verifyJWT, updateLocationValidator, validate, updateLocation);
router.patch('/onboard', verifyJWT, completeOnboarding);
router.post('/logout', verifyJWT, logout);

export default router;

