/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Urgency & Worker Ranking Algorithm (src/utils/urgencyScore.js)
 * ─────────────────────────────────────────────────────────────
 */

export function rankWorkers({ urgency = 3, isSOS = false, workers = [] }) {
  // Higher urgency gives higher weight to proximity and online status
  const distanceWeight = isSOS ? 0.6 : (urgency >= 4 ? 0.5 : 0.35);
  const trustWeight = isSOS ? 0.2 : (urgency >= 4 ? 0.3 : 0.45);
  const statusWeight = isSOS ? 0.2 : 0.2;

  return workers
    .map((worker) => {
      // Distance score: closer is better (0 - 100)
      const distance = Math.max(0.1, worker.distance || 1);
      const distanceScore = Math.max(0, 100 - distance * 10);

      // Trust score (0 - 100)
      const trustScore = worker.trustScore || 50;

      // Online status score
      const onlineScore = worker.isOnline ? 100 : 30;

      const matchScore = parseFloat(
        (
          distanceScore * distanceWeight +
          trustScore * trustWeight +
          onlineScore * statusWeight
        ).toFixed(1)
      );

      return {
        ...worker,
        matchScore,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export default { rankWorkers };

