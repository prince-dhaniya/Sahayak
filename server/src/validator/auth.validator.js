import { body } from 'express-validator';

export const registerValidator = [
  body('email')
    .exists().withMessage("Email is required").bail()
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .exists().withMessage("Password is required").bail()
    .trim()
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),

  body('name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),

  body('phone')
    .optional()
    .trim(),

  body('role')
    .optional()
    .isIn(['requester', 'worker', 'admin'])
    .withMessage('Role must be requester, worker, or admin'),
];

export const loginValidator = [
  body('email')
    .exists().withMessage("Email is required").bail()
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .exists().withMessage("Password is required").bail()
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
];

export const updateLocationValidator = [
  body('lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be a number between -90 and 90'),

  body('lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be a number between -180 and 180'),

  body('city')
    .optional()
    .isString()
    .trim(),

  body('locality')
    .optional()
    .isString()
    .trim(),
];

export default {
  registerValidator,
  loginValidator,
  updateLocationValidator,
};

