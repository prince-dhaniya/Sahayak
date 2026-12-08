/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Match Controller (src/controller/match.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  Matching Engine (Core Algorithm of Sahayak):
 *  1. Finds workers in the matching service category
 *  2. Filters workers in the same city
 *  3. Calculates distance from requester using Haversine formula
 *  4. Ranks candidates using composite urgency + distance + trust score
 *  5. Saves matches to the Request document
 * ─────────────────────────────────────────────────────────────
 */

import { Request } from '../models/request.model.js';
import { Helper } from '../models/helper.model.js';
import { haversine } from '../utils/distance.js';
import { rankWorkers } from '../utils/urgencyScore.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Find and rank nearby workers for a help request
 * POST /api/match
 */
export const findMatches = asyncHandler(async (req, res) => {
  const { requestId } = req.body;

  if (!requestId) {
    return res.status(400).json({
      success: false,
      message: 'requestId is required',
    });
  }

  // 1. Fetch the request
  const request = await Request.findById(requestId).populate('userId');
  if (!request) {
    return res.status(404).json({
      success: false,
      message: 'Request not found',
    });
  }

  // 2. Extract requester's GPS coordinates [lng, lat]
  const userCoords = request.location.coordinates;
  const userLat = userCoords[1];
  const userLng = userCoords[0];

  // 3. Find workers offering this service category
  const helpers = await Helper.find({ categories: request.category }).populate(
    'userId',
    'name phone location isOnline lastSeen city locality'
  );

  // 4. Filter workers within the same city
  const targetCity = request.userId?.city || '';
  const sameCityHelpers = targetCity
    ? helpers.filter(
        (h) => h.userId?.city && h.userId.city.toLowerCase() === targetCity.toLowerCase()
      )
    : helpers;

  // 5. For urgent / SOS requests, prioritize online workers
  let candidateHelpers = sameCityHelpers;
  if (request.urgency >= 4 || request.isSOS) {
    const onlineHelpers = sameCityHelpers.filter((h) => h.userId.isOnline);
    if (onlineHelpers.length > 0) {
      candidateHelpers = onlineHelpers;
    }
  }

  // 6. Calculate Haversine distance for each worker
  const workersWithDistance = candidateHelpers.map((helper) => {
    const helperCoords = helper.userId.location.coordinates;
    const distance = haversine(userLat, userLng, helperCoords[1], helperCoords[0]);

    return {
      helperId: helper._id,
      helper: helper.toObject ? helper.toObject() : helper,
      distance,
      trustScore: helper.trustScore,
      isOnline: helper.userId.isOnline,
    };
  });

  // 7. Rank workers using our urgency-weighted formula
  const rankedWorkers = rankWorkers({
    urgency: request.urgency,
    isSOS: request.isSOS,
    workers: workersWithDistance,
  });

  // 8. Save top 20 ranked workers on the request
  request.matchedHelpers = rankedWorkers.slice(0, 20).map((w) => ({
    helperId: w.helperId,
    score: w.matchScore,
    distance: w.distance,
  }));
  request.status = 'matched';
  await request.save();

  return res.status(200).json({
    success: true,
    message: `Found ${rankedWorkers.length} matching workers`,
    matches: rankedWorkers.slice(0, 20),
    request: {
      id: request._id,
      category: request.category,
      urgency: request.urgency,
      isSOS: request.isSOS,
    },
  });
});

export default { findMatches };
