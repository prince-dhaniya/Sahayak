/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Booking Controller (src/controller/booking.controller.js)
 * ─────────────────────────────────────────────────────────────
 *  VIVA / INTERVIEW EXPLANATION:
 *  Handles the entire booking workflow:
 *  1. Create booking (Locks the agreed price to prevent off-platform bargaining)
 *  2. Worker accepts booking
 *  3. Mark as completed (Triggers automatic trust score recalculation)
 *  4. Requester rates the job (Updates worker's rating and trust score)
 *  5. Report price mismatch (Dispute handling)
 *  Includes graceful in-memory fallback if MongoDB is offline.
 * ─────────────────────────────────────────────────────────────
 */

import mongoose from 'mongoose';
import { Booking } from '../models/booking.model.js';
import { Request } from '../models/request.model.js';
import { Helper } from '../models/helper.model.js';
import { User } from '../models/user.model.js';
import { recalculateTrustScore } from './trustScore.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// In-memory bookings store (populated dynamically as bookings are made)
export const inMemoryBookings = [];

/**
 * Create a new booking
 * POST /api/bookings
 */
export const createBooking = asyncHandler(async (req, res) => {
  // Workers cannot book any workers
  if (req.user && req.user.role === 'worker') {
    return res.status(403).json({
      success: false,
      message: 'Worker accounts cannot book workers. Only requesters can create bookings.',
    });
  }

  const {
    requestId,
    helperId,
    type,
    scheduledAt,
    serviceDate,
    agreedPrice,
    isSOS,
    customerName,
    customerPhone,
    address,
  } = req.body;

  if (mongoose.connection.readyState === 1) {
    try {
      let helper = null;
      if (helperId) {
        helper = await Helper.findById(helperId);
      }
      if (!helper) {
        helper = await Helper.findOne().populate('userId');
      }

      if (helper) {
        let bookingUserId = req.user ? req.user._id : null;
        if (!bookingUserId) {
          const phone = customerPhone || '9876543210';
          let customer = await User.findOne({ phone });
          if (!customer) {
            const customerCity = req.body.city || helper.userId?.city || (req.user && req.user.city) || 'Delhi';
            customer = await User.create({
              name: customerName || 'Customer',
              email: `customer_${Date.now()}@sahayak.local`,
              password: 'password123',
              phone,
              role: 'requester',
              city: customerCity,
              locality: address || 'Local',
            });
          }
          bookingUserId = customer._id;
        }

        const price = agreedPrice || helper.priceRange?.min || 300;

        const booking = await Booking.create({
          requestId: requestId || null,
          userId: bookingUserId,
          helperId: helper._id,
          type: type || 'instant',
          scheduledAt: scheduledAt || serviceDate ? new Date(scheduledAt || serviceDate) : new Date(),
          agreedPrice: price,
          finalPrice: price,
          isSOS: isSOS || false,
          status: 'confirmed',
        });

        if (requestId) {
          await Request.findByIdAndUpdate(requestId, {
            status: 'accepted',
            acceptedHelper: helper._id,
          });
        }

        helper.jobsAccepted = (helper.jobsAccepted || 0) + 1;
        await helper.save();

        await booking.populate('userId', 'name phone');
        await booking.populate({
          path: 'helperId',
          populate: { path: 'userId', select: 'name phone isOnline avatar' },
        });

        return res.status(201).json({
          success: true,
          message: 'Booking created successfully',
          booking,
        });
      }
    } catch (err) {
      console.warn('MongoDB booking failed, falling back to in-memory:', err.message);
    }
  }

  // In-Memory Fallback
  const newBooking = {
    _id: `booking_${Date.now()}`,
    helperId: {
      _id: helperId || 'mock_helper',
      userId: { name: 'Verified Helper', phone: '9876543210' },
      categories: ['general'],
    },
    userId: { name: customerName || 'Customer', phone: customerPhone || '9876543210' },
    status: 'confirmed',
    paymentStatus: 'pending',
    paymentMethod: '',
    agreedPrice: agreedPrice || 350,
    scheduledAt: scheduledAt || serviceDate || new Date(),
    isSOS: isSOS || false,
  };
  inMemoryBookings.unshift(newBooking);

  return res.status(201).json({
    success: true,
    message: 'Booking created successfully (Demo Mode)',
    booking: newBooking,
  });
});

/**
 * Worker accepts the booking
 * PATCH /api/bookings/:id/accept
 */
export const acceptBooking = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const booking = await Booking.findById(req.params.id);
      if (booking) {
        booking.status = 'in_progress';
        await booking.save();
        return res.status(200).json({ success: true, message: 'Booking marked in progress', booking });
      }
    } catch (err) {
      console.warn('DB accept error:', err.message);
    }
  }

  const b = inMemoryBookings.find((x) => x._id === req.params.id);
  if (b) b.status = 'in_progress';

  return res.status(200).json({
    success: true,
    message: 'Booking marked in progress',
    booking: b,
  });
});

/**
 * Mark booking completed & trigger trust score recalculation
 * PATCH /api/bookings/:id/complete
 */
export const completeBooking = asyncHandler(async (req, res) => {
  const { finalPrice } = req.body;

  if (mongoose.connection.readyState === 1) {
    try {
      const booking = await Booking.findById(req.params.id);
      if (booking) {
        booking.status = 'completed';
        booking.finalPrice = finalPrice || booking.agreedPrice;
        booking.completedAt = new Date();
        if (booking.paymentStatus !== 'paid') {
          booking.paymentStatus = 'paid';
          booking.paymentMethod = booking.paymentMethod || 'cash';
          booking.paidAt = new Date();
        }
        await booking.save();

        const helper = await Helper.findById(booking.helperId);
        if (helper) {
          helper.jobsCompleted = (helper.jobsCompleted || 0) + 1;
          await helper.save();
          await recalculateTrustScore(helper._id);
        }

        return res.status(200).json({ success: true, message: 'Booking completed successfully', booking });
      }
    } catch (err) {
      console.warn('DB complete error:', err.message);
    }
  }

  const b = inMemoryBookings.find((x) => x._id === req.params.id);
  if (b) {
    b.status = 'completed';
    b.finalPrice = finalPrice || b.agreedPrice;
    if (b.paymentStatus !== 'paid') {
      b.paymentStatus = 'paid';
      b.paymentMethod = b.paymentMethod || 'cash';
      b.paidAt = new Date();
    }
  }

  return res.status(200).json({
    success: true,
    message: 'Booking completed successfully',
    booking: b,
  });
});

/**
 * Requester rates completed booking
 * PATCH /api/bookings/:id/rate
 */
export const rateBooking = asyncHandler(async (req, res) => {
  const { rating, review } = req.body;

  if (mongoose.connection.readyState === 1) {
    try {
      const booking = await Booking.findById(req.params.id);
      if (booking) {
        booking.rating = Number(rating) || 5;
        booking.review = review || '';
        await booking.save();

        const helper = await Helper.findById(booking.helperId);
        if (helper) {
          helper.totalRatings = (helper.totalRatings || 0) + 1;
          helper.ratingSum = (helper.ratingSum || 0) + (Number(rating) || 5);
          await helper.save();
          await recalculateTrustScore(helper._id);
        }

        return res.status(200).json({ success: true, message: 'Rating submitted successfully', booking });
      }
    } catch (err) {
      console.warn('DB rate error:', err.message);
    }
  }

  const b = inMemoryBookings.find((x) => x._id === req.params.id);
  if (b) {
    b.rating = Number(rating) || 5;
    b.review = review || '';
  }

  return res.status(200).json({
    success: true,
    message: 'Rating submitted successfully',
    booking: b,
  });
});

/**
 * Report price discrepancy (anti-off-platform protection)
 * POST /api/bookings/:id/report-price
 */
export const reportPriceMismatch = asyncHandler(async (req, res) => {
  const { reason, note, reportedPrice } = req.body;

  if (mongoose.connection.readyState === 1) {
    try {
      const booking = await Booking.findById(req.params.id);
      if (booking) {
        booking.status = 'disputed';
        booking.priceMismatchReported = true;
        booking.priceMismatchNote = note || reason || `Reported price: ${reportedPrice}`;
        await booking.save();
        return res.status(200).json({ success: true, message: 'Price mismatch reported', booking });
      }
    } catch (err) {
      console.warn('DB dispute error:', err.message);
    }
  }

  const b = inMemoryBookings.find((x) => x._id === req.params.id);
  if (b) {
    b.status = 'disputed';
    b.priceMismatchReported = true;
    b.priceMismatchNote = note || reason || `Reported price: ${reportedPrice}`;
  }

  return res.status(200).json({
    success: true,
    message: 'Price mismatch reported successfully',
    booking: b,
  });
});

/**
 * Get all bookings
 * GET /api/bookings
 */
export const getBookings = asyncHandler(async (req, res) => {
  let result = [];

  if (mongoose.connection.readyState === 1) {
    try {
      const filter = {};
      if (req.user) {
        if (req.user.role === 'requester') {
          filter.userId = req.user._id;
        } else if (req.user.role === 'worker') {
          const helper = await Helper.findOne({ userId: req.user._id });
          if (helper) filter.helperId = helper._id;
        }
      }

      result = await Booking.find(filter)
        .populate('userId', 'name phone')
        .populate({
          path: 'helperId',
          populate: { path: 'userId', select: 'name phone isOnline avatar' },
        })
        .populate('requestId', 'category rawText')
        .sort({ createdAt: -1 });
    } catch (err) {
      console.warn('DB getBookings error:', err.message);
    }
  }

  if (result.length === 0) {
    result = inMemoryBookings;
  }

  return res.status(200).json({
    success: true,
    count: result.length,
    bookings: result,
  });
});

/**
 * Worker Analytics & Revenue Breakdown (Aggregation Pipeline)
 * GET /api/bookings/worker/analytics
 */
export const getWorkerAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id || req.user.id;

  let helper = null;
  if (mongoose.connection.readyState === 1) {
    try {
      helper = await Helper.findOne({ userId });
    } catch (e) {
      console.warn('Error fetching helper for analytics:', e.message);
    }
  }

  const helperId = helper?._id;

  // Default / Fallback structure
  let overview = {
    totalRevenue: 0,
    pendingRevenue: 0,
    totalBookings: 0,
    completedJobs: 0,
    inProgressJobs: 0,
    confirmedJobs: 0,
    avgJobValue: 0,
  };
  let dailyRevenue = [];
  let topCustomers = [];
  let recentWorkDetails = [];

  // If MongoDB is connected and we have a helperId, run aggregation pipelines
  if (mongoose.connection.readyState === 1 && helperId) {
    try {
      const helperObjectId = new mongoose.Types.ObjectId(helperId);

      // Aggregation Pipeline 1: Overall Revenue & Metrics
      const overviewStats = await Booking.aggregate([
        { $match: { helperId: helperObjectId } },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            completedJobs: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            inProgressJobs: {
              $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
            },
            confirmedJobs: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
            totalRevenue: {
              $sum: {
                $cond: [
                  { $or: [{ $eq: ['$paymentStatus', 'paid'] }, { $eq: ['$status', 'completed'] }] },
                  { $ifNull: ['$finalPrice', '$agreedPrice'] },
                  0,
                ],
              },
            },
            pendingRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$paymentStatus', 'paid'] },
                      { $in: ['$status', ['in_progress', 'confirmed']] },
                    ],
                  },
                  '$agreedPrice',
                  0,
                ],
              },
            },
            avgJobValue: {
              $avg: {
                $cond: [
                  { $or: [{ $eq: ['$paymentStatus', 'paid'] }, { $eq: ['$status', 'completed'] }] },
                  { $ifNull: ['$finalPrice', '$agreedPrice'] },
                  null,
                ],
              },
            },
          },
        },
      ]);

      if (overviewStats.length > 0) {
        overview = {
          totalRevenue: overviewStats[0].totalRevenue || 0,
          pendingRevenue: overviewStats[0].pendingRevenue || 0,
          totalBookings: overviewStats[0].totalBookings || 0,
          completedJobs: overviewStats[0].completedJobs || 0,
          inProgressJobs: overviewStats[0].inProgressJobs || 0,
          confirmedJobs: overviewStats[0].confirmedJobs || 0,
          avgJobValue: Math.round(overviewStats[0].avgJobValue || 0),
        };
      }

      // Aggregation Pipeline 2: Daily Revenue by Date
      dailyRevenue = await Booking.aggregate([
        {
          $match: {
            helperId: helperObjectId,
            $or: [{ paymentStatus: 'paid' }, { status: 'completed' }],
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: { $ifNull: ['$paidAt', '$completedAt', '$updatedAt', '$createdAt'] },
              },
            },
            totalAmount: { $sum: { $ifNull: ['$finalPrice', '$agreedPrice'] } },
            jobsCount: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 10 },
        {
          $project: {
            date: '$_id',
            totalAmount: 1,
            jobsCount: 1,
            _id: 0,
          },
        },
      ]);

      // Aggregation Pipeline 3: Top 3 Customers
      topCustomers = await Booking.aggregate([
        { $match: { helperId: helperObjectId } },
        {
          $group: {
            _id: '$userId',
            totalSpent: {
              $sum: {
                $cond: [
                  { $or: [{ $eq: ['$paymentStatus', 'paid'] }, { $eq: ['$status', 'completed'] }] },
                  { $ifNull: ['$finalPrice', '$agreedPrice'] },
                  0,
                ],
              },
            },
            totalJobs: { $sum: 1 },
            completedJobs: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            lastBookingDate: { $max: '$createdAt' },
          },
        },
        { $sort: { totalSpent: -1, totalJobs: -1 } },
        { $limit: 3 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'customerDetails',
          },
        },
        { $unwind: { path: '$customerDetails', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            customerId: '$_id',
            name: { $ifNull: ['$customerDetails.name', 'Valued Customer'] },
            phone: { $ifNull: ['$customerDetails.phone', ''] },
            city: { $ifNull: ['$customerDetails.city', ''] },
            totalSpent: 1,
            totalJobs: 1,
            completedJobs: 1,
            lastBookingDate: 1,
          },
        },
      ]);

      // Work Details with Payment Status
      const workerBookings = await Booking.find({ helperId: helperObjectId })
        .populate('userId', 'name phone email city locality')
        .populate('requestId', 'category rawText urgency')
        .sort({ createdAt: -1 })
        .limit(30);

      recentWorkDetails = workerBookings.map((b) => {
        const isPaid = b.paymentStatus === 'paid' || b.status === 'completed';
        let paymentLabel = 'Unpaid';
        if (isPaid) paymentLabel = 'Paid';
        else if (b.status === 'in_progress') paymentLabel = 'Payment Pending';
        else if (b.status === 'confirmed') paymentLabel = 'Unpaid (Confirmed)';
        else if (b.status === 'disputed') paymentLabel = 'Disputed';

        return {
          _id: b._id,
          date: b.scheduledAt || b.createdAt,
          customerName: b.userId?.name || 'Customer',
          customerPhone: b.userId?.phone || '',
          customerCity: b.userId?.city || '',
          customerLocality: b.userId?.locality || '',
          workDetail: b.requestId?.rawText || (b.isSOS ? '🚨 Emergency SOS Assistance' : 'Service Appointment'),
          category: b.requestId?.category || (b.helperId?.categories?.[0] || 'General Service'),
          agreedPrice: b.agreedPrice,
          finalPrice: b.finalPrice || b.agreedPrice,
          status: b.status,
          paymentStatus: paymentLabel,
          paymentMethod: b.paymentMethod || '',
          razorpayPaymentId: b.razorpayPaymentId || '',
          isPaid,
          isSOS: b.isSOS,
          rating: b.rating,
          review: b.review || '',
        };
      });
    } catch (aggErr) {
      console.warn('MongoDB Aggregation failed, using fallback:', aggErr.message);
    }
  }

  // Graceful In-Memory fallback if empty or offline
  if (recentWorkDetails.length === 0 && inMemoryBookings.length > 0) {
    const list = inMemoryBookings;
    let rev = 0;
    let pend = 0;
    let comp = 0;
    let inProg = 0;
    let conf = 0;

    const customerMap = {};

    list.forEach((b) => {
      const price = Number(b.finalPrice || b.agreedPrice || 350);
      const isPaid = b.paymentStatus === 'paid' || b.status === 'completed';

      if (b.status === 'completed') comp += 1;
      else if (b.status === 'in_progress') inProg += 1;
      else if (b.status === 'confirmed') conf += 1;

      if (isPaid) {
        rev += price;
      } else if (b.status === 'in_progress' || b.status === 'confirmed') {
        pend += price;
      }

      const cName = b.userId?.name || 'Customer';
      if (!customerMap[cName]) {
        customerMap[cName] = {
          name: cName,
          phone: b.userId?.phone || '9876543210',
          city: b.userId?.city || '',
          totalSpent: 0,
          totalJobs: 0,
          completedJobs: 0,
        };
      }
      customerMap[cName].totalJobs += 1;
      if (isPaid) {
        customerMap[cName].totalSpent += price;
      }
      if (b.status === 'completed') {
        customerMap[cName].completedJobs += 1;
      }
    });

    overview = {
      totalRevenue: rev,
      pendingRevenue: pend,
      totalBookings: list.length,
      completedJobs: comp,
      inProgressJobs: inProg,
      confirmedJobs: conf,
      avgJobValue: comp > 0 ? Math.round(rev / comp) : 350,
    };

    topCustomers = Object.values(customerMap)
      .sort((a, b) => b.totalSpent - a.totalSpent || b.totalJobs - a.totalJobs)
      .slice(0, 3);

    recentWorkDetails = list.map((b) => ({
      _id: b._id,
      date: b.scheduledAt || new Date(),
      customerName: b.userId?.name || 'Customer',
      customerPhone: b.userId?.phone || '',
      customerCity: '',
      customerLocality: '',
      workDetail: b.requestId?.rawText || (b.isSOS ? '🚨 Emergency SOS Assistance' : 'Service Appointment'),
      category: b.requestId?.category || 'General Service',
      agreedPrice: b.agreedPrice || 350,
      finalPrice: b.finalPrice || b.agreedPrice || 350,
      status: b.status,
      paymentStatus: (b.paymentStatus === 'paid' || b.status === 'completed') ? 'Paid' : (b.status === 'in_progress' ? 'Payment Pending' : 'Unpaid (Confirmed)'),
      isPaid: b.paymentStatus === 'paid' || b.status === 'completed',
      isSOS: b.isSOS,
      rating: b.rating,
      review: b.review || '',
    }));
  }

  return res.status(200).json({
    success: true,
    overview,
    dailyRevenue,
    topCustomers,
    workDetails: recentWorkDetails,
  });
});

export default {
  createBooking,
  acceptBooking,
  completeBooking,
  rateBooking,
  reportPriceMismatch,
  getBookings,
  getWorkerAnalytics,
};
