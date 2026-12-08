/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Trust Score Controller (src/controller/trustScore.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  Recalculates a worker's trust score (0 - 100) based on:
 *  - Ratings (40%)
 *  - Completion rate (30%)
 *  - Response time (20%)
 *  - Job volume (10%)
 *  Stores each recalculation in the TrustScore audit log.
 * ─────────────────────────────────────────────────────────────
 */

import { TrustScore } from '../models/trustScore.model.js';
import { Helper } from '../models/helper.model.js';
import { calculateTrustScore } from '../utils/trustFormula.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Internal helper to recalculate a worker's trust score
 */
export const recalculateTrustScore = async (helperId) => {
  try {
    const helper = await Helper.findById(helperId);
    if (!helper) return null;

    // Run the trust formula
    const result = calculateTrustScore({
      avgResponseTime: helper.avgResponseTime,
      jobsCompleted: helper.jobsCompleted,
      jobsAccepted: helper.jobsAccepted,
      avgRating: helper.avgRating,
      totalRatings: helper.totalRatings,
    });

    // Update Helper profile with new score
    helper.trustScore = result.score;
    await helper.save();

    // Create entry in TrustScore audit collection
    await TrustScore.create({
      helperId,
      score: result.score,
      components: result.components,
      rawInputs: result.rawInputs,
    });

    console.log(`⭐ Trust score for ${helperId} updated to ${result.score}`);
    return result.score;
  } catch (error) {
    console.error('Error recalculating trust score:', error);
    return null;
  }
};

/**
 * Get audit history of trust score changes
 * GET /api/trust/:helperId
 */
export const getTrustHistory = asyncHandler(async (req, res) => {
  const { helperId } = req.params;

  const history = await TrustScore.find({ helperId })
    .sort({ calculatedAt: -1 })
    .limit(10);

  return res.status(200).json({
    success: true,
    history,
  });
});

export default {
  recalculateTrustScore,
  getTrustHistory,
};
