/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Request Controller (src/controller/request.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  Handles help requests:
 *  1. When a requester describes their problem in raw text,
 *     the AI categorizer detects the category and urgency.
 *  2. For SOS requests, urgency is set to maximum (5).
 * ─────────────────────────────────────────────────────────────
 */

import { Request } from '../models/request.model.js';
import { User } from '../models/user.model.js';
import { categorizeWithAI } from '../utils/aiApi.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Create a new help request
 * POST /api/requests
 */
export const createRequest = asyncHandler(async (req, res) => {
  // Workers cannot create help requests
  if (req.user && req.user.role === 'worker') {
    return res.status(403).json({
      success: false,
      message: 'Worker accounts cannot post help requests. Only requesters can create requests.',
    });
  }

  const { rawText, category, urgency, location, city, locality, isSOS, customerName, customerPhone } = req.body;

  const targetCity = (city && city.trim()) ? city.trim() : (req.user?.city || 'Delhi');
  const targetLocality = (locality && locality.trim()) ? locality.trim() : (req.user?.locality || 'Local');

  // 1. Resolve requester (logged in or guest)
  let requesterId = req.user ? req.user._id : null;
  if (!requesterId) {
    const phone = customerPhone || '9876543210';
    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({
        name: customerName || 'Citizen in Need',
        email: `citizen_${Date.now()}@sahayak.local`,
        password: 'password123',
        phone,
        role: 'requester',
        city: targetCity,
        locality: targetLocality,
      });
    }
    requesterId = user._id;
  }

  // 2. Run AI categorization if rawText is provided and category isn't manually chosen
  let aiResult = {
    category: category || 'general',
    urgency: urgency || 3,
    confidence: 1.0,
  };

  if (rawText && (!category || category === 'general' || category === 'All')) {
    aiResult = await categorizeWithAI(rawText);
  }

  // 3. Create the Request document in MongoDB
  const request = await Request.create({
    userId: requesterId,
    rawText: rawText || (isSOS ? '🚨 Emergency SOS Triggered' : 'General help requested'),
    category: aiResult.category,
    urgency: isSOS ? 5 : (urgency || aiResult.urgency),
    aiConfidence: aiResult.confidence,
    location: location || { type: 'Point', coordinates: [77.2090, 28.6139] },
    locality: targetLocality,
    isSOS: isSOS || false,
    status: 'pending',
  });

  // 4. Populate user details
  await request.populate('userId', 'name phone locality');

  return res.status(201).json({
    success: true,
    message: isSOS ? '🚨 Emergency SOS broadcasted!' : 'Help request created successfully',
    request,
    aiClassification: aiResult,
  });
});

/**
 * List requests with optional filters
 * GET /api/requests
 */
export const getRequests = asyncHandler(async (req, res) => {
  const { status, category, isSOS, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (category && category !== 'All') filter.category = category.toLowerCase();
  if (isSOS !== undefined) filter.isSOS = isSOS === 'true';

  if (req.user && req.user.role === 'requester') {
    filter.userId = req.user._id;
  }

  const parsedPage = parseInt(page, 10);
  const parsedLimit = parseInt(limit, 10);

  const requests = await Request.find(filter)
    .populate('userId', 'name phone locality')
    .populate('acceptedHelper')
    .sort({ isSOS: -1, urgency: -1, createdAt: -1 })
    .skip((parsedPage - 1) * parsedLimit)
    .limit(parsedLimit);

  const total = await Request.countDocuments(filter);

  return res.status(200).json({
    success: true,
    requests,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      pages: Math.ceil(total / parsedLimit),
    },
  });
});

/**
 * Get request by ID
 * GET /api/requests/:id
 */
export const getRequest = asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id)
    .populate('userId', 'name phone locality location')
    .populate({
      path: 'matchedHelpers.helperId',
      populate: { path: 'userId', select: 'name phone isOnline location' },
    })
    .populate({
      path: 'acceptedHelper',
      populate: { path: 'userId', select: 'name phone isOnline' },
    });

  if (!request) {
    return res.status(404).json({
      success: false,
      message: 'Request not found',
    });
  }

  return res.status(200).json({
    success: true,
    request,
  });
});

/**
 * Update request status
 * PATCH /api/requests/:id
 */
export const updateRequest = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const request = await Request.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );

  if (!request) {
    return res.status(404).json({
      success: false,
      message: 'Request not found',
    });
  }

  return res.status(200).json({
    success: true,
    request,
  });
});

/**
 * Cancel a request
 * DELETE /api/requests/:id
 */
export const deleteRequest = asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);

  if (!request) {
    return res.status(404).json({
      success: false,
      message: 'Request not found',
    });
  }

  request.status = 'cancelled';
  await request.save();

  return res.status(200).json({
    success: true,
    message: 'Request cancelled successfully',
  });
});

export default {
  createRequest,
  getRequests,
  getRequest,
  updateRequest,
  deleteRequest,
};
