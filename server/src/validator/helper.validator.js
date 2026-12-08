import { body } from 'express-validator';

export const updateHelperValidator = [
  body('categories')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Categories must be a non-empty array of strings'),

  body('priceRange.min')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Minimum price must be a non-negative number'),

  body('priceRange.max')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Maximum price must be a non-negative number'),

  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),

  body('experienceYears')
    .optional()
    .isNumeric({ min: 0 })
    .withMessage('Experience years must be a positive number'),
];

export default {
  updateHelperValidator,
};

