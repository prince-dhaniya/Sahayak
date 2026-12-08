/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — AI Controller (src/controller/ai.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  Allows the frontend to classify user text in real-time
 *  (detecting service category and urgency from 1 to 5)
 *  before submitting a request.
 * ─────────────────────────────────────────────────────────────
 */

import { categorizeWithAI, CATEGORIES } from '../utils/aiApi.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Classify free-text problem
 * POST /api/ai/categorize
 */
export const categorize = asyncHandler(async (req, res) => {
  const { text } = req.body;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please provide text to categorize',
    });
  }

  const result = await categorizeWithAI(text);

  return res.status(200).json({
    success: true,
    classification: result,
  });
});

/**
 * Get list of all supported service categories
 * GET /api/ai/categories
 */
export const getCategories = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    categories: CATEGORIES,
  });
});

export default {
  categorize,
  getCategories,
};
