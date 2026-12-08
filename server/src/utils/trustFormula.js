/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Trust Score Formula (src/utils/trustFormula.js)
 * ─────────────────────────────────────────────────────────────
 *  Calculates trust score (0 - 100) based on:
 *  - Ratings (40%)
 *  - Completion rate (30%)
 *  - Response time (20%)
 *  - Total experience / volume (10%)
 */

export function calculateTrustScore({
  avgResponseTime = 15,
  jobsCompleted = 0,
  jobsAccepted = 0,
  avgRating = 0,
  totalRatings = 0,
}) {
  // 1. Rating component (0 - 40 points)
  const ratingScore = Math.min(40, (avgRating / 5) * 40);

  // 2. Completion rate component (0 - 30 points)
  const completionRate =
    jobsAccepted > 0 ? jobsCompleted / jobsAccepted : 1;
  const completionScore = completionRate * 30;

  // 3. Response time component (0 - 20 points)
  // Faster response (< 5 min) gets 20, slower gets fewer points
  let responseScore = 10;
  if (avgResponseTime <= 5) responseScore = 20;
  else if (avgResponseTime <= 15) responseScore = 15;
  else if (avgResponseTime <= 30) responseScore = 10;
  else responseScore = 5;

  // 4. Volume bonus (0 - 10 points)
  const volumeScore = Math.min(10, jobsCompleted * 0.5);

  const rawScore = ratingScore + completionScore + responseScore + volumeScore;
  const score = Math.max(10, Math.min(100, Math.round(rawScore)));

  return {
    score,
    components: {
      responseTimeFactor: parseFloat((responseScore / 20).toFixed(2)),
      completionRate: parseFloat(completionRate.toFixed(2)),
      normalizedRating: parseFloat((avgRating / 5).toFixed(2)),
      weights: {
        responseTime: 20,
        completion: 30,
        rating: 40,
        volume: 10,
      },
    },
    rawInputs: {
      avgResponseTimeSeconds: avgResponseTime * 60,
      jobsCompleted,
      jobsAccepted,
      avgRating,
      totalRatings,
    },
  };
}

export default { calculateTrustScore };

