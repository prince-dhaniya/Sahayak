/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Clean Dashboard (pages/Dashboard.jsx)
 * ─────────────────────────────────────────────────────────────
 *  - Worker Command Center: Revenue analytics, top 3 customers,
 *    daily revenue, QR Payment Scanner for requester, accept/complete jobs.
 *  - Requester Dashboard: Razorpay payment gateway, booking history,
 *    rating & review, price mismatch dispute.
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../services/api';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, userCity } = useAuth();
  const isWorker = user?.role === 'worker';
  const isRequester = user?.role === 'requester' || user?.role === 'admin';

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [alertMsg, setAlertMsg] = useState('');
  const [helperProfile, setHelperProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Modals state
  const [ratingBooking, setRatingBooking] = useState(null);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [disputeBooking, setDisputeBooking] = useState(null);
  const [reportedPrice, setReportedPrice] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  // Razorpay Checkout (Demo Modal fallback) state
  const [payingBookingId, setPayingBookingId] = useState(null);
  const [rzpDemoModal, setRzpDemoModal] = useState(null); // { booking, order, amount }
  const [demoPayMethod, setDemoPayMethod] = useState('razorpay');
  const [verifyingPay, setVerifyingPay] = useState(false);

  // Worker QR Scanner Modal state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerData, setScannerData] = useState(null);
  const [scannerAmount, setScannerAmount] = useState('');
  const [scannerCustomer, setScannerCustomer] = useState('');
  const [upiInput, setUpiInput] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);

  // 1. Fetch bookings
  const fetchBookings = () => {
    setLoading(true);
    bookingService.getBookings()
      .then((data) => setBookings(data?.bookings || (Array.isArray(data) ? data : [])))
      .catch((err) => console.error('Error fetching bookings:', err))
      .finally(() => setLoading(false));
  };

  // 2. Fetch worker analytics (from MongoDB Aggregation Pipeline)
  const fetchWorkerAnalytics = () => {
    if (isWorker || user?.role === 'admin') {
      setAnalyticsLoading(true);
      bookingService.getWorkerAnalytics()
        .then((data) => data?.success && setAnalytics(data))
        .catch((err) => console.warn('Could not fetch analytics:', err.message))
        .finally(() => setAnalyticsLoading(false));
    }
  };

  useEffect(() => {
    fetchBookings();
    if (user && (user.role === 'worker' || user.role === 'admin')) {
      fetchWorkerAnalytics();
      api.get('/auth/me')
        .then((res) => {
          if (res.data?.helperProfile) {
            setHelperProfile(res.data.helperProfile);
            if (res.data.helperProfile.upiId) setUpiInput(res.data.helperProfile.upiId);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  // Worker Action: Accept Job
  const handleAcceptJob = async (id) => {
    try {
      await bookingService.acceptBooking(id);
      setAlertMsg('✅ Booking accepted! Status is now In Progress.');
      fetchBookings();
      fetchWorkerAnalytics();
      setTimeout(() => setAlertMsg(''), 4000);
    } catch (err) {
      alert('Failed to accept: ' + (err.response?.data?.message || err.message));
    }
  };

  // Worker Action: Complete Job
  const handleCompleteJob = async (id, price) => {
    try {
      await bookingService.completeBooking(id, price);
      setAlertMsg('🎉 Job marked completed! Trust score updated.');
      fetchBookings();
      fetchWorkerAnalytics();
      setTimeout(() => setAlertMsg(''), 4000);
    } catch (err) {
      alert('Failed to complete: ' + (err.response?.data?.message || err.message));
    }
  };

  // Requester Action: Pay via Razorpay Gateway
  const handlePayWithRazorpay = async (booking) => {
    setPayingBookingId(booking._id);
    try {
      const data = await paymentService.createOrder(booking._id);

      // Live Razorpay Checkout if API keys are configured and script loaded
      if (data.mode === 'live' && window.Razorpay) {
        const options = {
          key: data.keyId,
          amount: data.order.amount,
          currency: data.order.currency || 'INR',
          name: 'Sahayak',
          description: `Payment for ${booking.requestId?.category || 'Service Booking'}`,
          order_id: data.order.id,
          handler: async (response) => {
            try {
              await paymentService.verifyPayment({
                bookingId: booking._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                paymentMethod: 'razorpay',
              });
              setAlertMsg(`💳 Payment of ₹${data.amount} successful via Razorpay!`);
              fetchBookings();
              setTimeout(() => setAlertMsg(''), 5000);
            } catch (err) {
              alert('Payment verification failed: ' + (err.response?.data?.message || err.message));
            }
          },
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.phone || '',
          },
          theme: { color: '#059669' },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Test/Demo Razorpay Checkout Modal when live keys are not set in .env
        setRzpDemoModal({ booking, order: data.order, amount: data.amount });
        setDemoPayMethod('razorpay');
      }
    } catch (err) {
      alert('Could not initiate payment: ' + (err.response?.data?.message || err.message));
    } finally {
      setPayingBookingId(null);
    }
  };

  // Confirm Demo Razorpay Checkout payment
  const handleDemoPayConfirm = async () => {
    if (!rzpDemoModal) return;
    setVerifyingPay(true);
    try {
      const fakePaymentId = `pay_demo_${Date.now()}`;
      await paymentService.verifyPayment({
        bookingId: rzpDemoModal.booking._id,
        razorpay_order_id: rzpDemoModal.order.id,
        razorpay_payment_id: fakePaymentId,
        razorpay_signature: 'demo_signature_verified',
        paymentMethod: demoPayMethod,
      });
      setAlertMsg(`✅ ₹${rzpDemoModal.amount} paid successfully! Receipt ID: ${fakePaymentId}`);
      setRzpDemoModal(null);
      fetchBookings();
      setTimeout(() => setAlertMsg(''), 5000);
    } catch (err) {
      alert('Payment failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setVerifyingPay(false);
    }
  };

  // Worker Action: Open QR Payment Scanner
  const handleOpenScanner = async (booking = null) => {
    const amt = booking ? Number(booking.finalPrice || booking.agreedPrice || 0) : '';
    setScannerAmount(amt);
    setScannerCustomer(booking?.userId?.name || '');
    setScannerOpen(true);
    try {
      const data = await paymentService.getWorkerQR({
        amount: amt || 0,
        bookingId: booking?._id || '',
      });
      setScannerData(data);
      if (!upiInput && data?.upiId) setUpiInput(data.upiId);
    } catch (err) {
      console.error('Failed to load QR scanner:', err);
    }
  };

  // Refresh QR when worker changes amount
  const handleRefreshQR = async (newAmt) => {
    setScannerAmount(newAmt);
    try {
      const data = await paymentService.getWorkerQR({ amount: Number(newAmt) || 0 });
      setScannerData(data);
    } catch (err) {
      console.error('QR refresh failed:', err);
    }
  };

  // Save Worker UPI ID
  const handleSaveUpi = async (e) => {
    e.preventDefault();
    if (!upiInput.trim() || !upiInput.includes('@')) {
      alert('Enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl)');
      return;
    }
    setSavingUpi(true);
    try {
      await paymentService.updateWorkerUpi(upiInput.trim());
      const updated = await paymentService.getWorkerQR({ amount: Number(scannerAmount) || 0 });
      setScannerData(updated);
      setAlertMsg('✅ Scanner UPI ID updated!');
      setTimeout(() => setAlertMsg(''), 3000);
    } catch (err) {
      alert('Failed to update UPI ID: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingUpi(false);
    }
  };

  // Customer Action: Rate Booking
  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (!ratingBooking) return;
    try {
      await bookingService.rateBooking(ratingBooking._id, stars, reviewText);
      setAlertMsg(`⭐ Rating of ${stars} stars submitted! Worker trust score updated.`);
      setRatingBooking(null);
      setReviewText('');
      fetchBookings();
      setTimeout(() => setAlertMsg(''), 4000);
    } catch (err) {
      alert('Rating failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Customer Action: Report Price Disparity
  const handleDisputeSubmit = async (e) => {
    e.preventDefault();
    if (!disputeBooking) return;
    try {
      await bookingService.reportPriceMismatch(disputeBooking._id, reportedPrice, disputeReason);
      setAlertMsg('⚠️ Price mismatch recorded for investigation.');
      setDisputeBooking(null);
      setReportedPrice('');
      setDisputeReason('');
      fetchBookings();
      setTimeout(() => setAlertMsg(''), 4000);
    } catch (err) {
      alert('Dispute failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const isBookingPaid = (b) => b.paymentStatus === 'paid' || b.status === 'completed';

  // Filter Bookings
  const filteredBookings = bookings.filter((b) => {
    if (activeFilter === 'completed') return isBookingPaid(b);
    if (activeFilter === 'active') return b.status === 'in_progress';
    if (activeFilter === 'confirmed') return !isBookingPaid(b) && b.status !== 'disputed';
    if (activeFilter === 'disputed') return b.status === 'disputed';
    return true;
  });

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px 80px' }}>

      {/* ─── HEADER PROFILE BAR ─── */}
      <div style={{
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: '20px 24px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: isWorker ? '#eff6ff' : '#ecfdf5',
            color: isWorker ? '#2563eb' : '#059669',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.6rem',
            fontWeight: 800,
          }}>
            {user?.name ? user.name[0].toUpperCase() : '👤'}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ fontSize: '1.45rem', color: '#0f172a', margin: 0, fontWeight: 800 }}>
                {user ? user.name : 'Sahayak Dashboard'}
              </h1>
              <span style={{
                background: isWorker ? '#e0e7ff' : '#dcfce7',
                color: isWorker ? '#3730a3' : '#166534',
                padding: '2px 10px',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}>
                {isWorker ? '🛠️ Worker' : '👤 Requester'}
              </span>
            </div>
            <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '3px' }}>
              {user?.city || userCity || 'Location not set'}{user?.locality ? `, ${user.locality}` : ''} {user?.phone ? `• 📞 ${user.phone}` : ''} • ✉️ {user?.email || 'N/A'}
            </div>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {isWorker ? (
            <>
              <button
                onClick={() => handleOpenScanner()}
                style={{
                  background: '#1e293b',
                  color: 'white',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>📱</span>
                <span>Show Payment Scanner</span>
              </button>
              <button
                onClick={() => { fetchBookings(); fetchWorkerAnalytics(); }}
                disabled={analyticsLoading}
                style={{
                  background: '#059669',
                  color: 'white',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{analyticsLoading ? '⏳' : '🔄'}</span>
                <span>{analyticsLoading ? 'Updating...' : 'Refresh Stats'}</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/directory" style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '9px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none' }}>
                + Book Helper
              </Link>
              <Link to="/post-request" style={{ background: '#059669', color: 'white', padding: '9px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none' }}>
                + Post AI Request
              </Link>
            </>
          )}
        </div>
      </div>

      {/* ─── ONBOARDING ALERT ─── */}
      {user && user.onboardingCompleted === false && (
        <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '12px', padding: '14px 20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <strong style={{ color: '#92400e' }}>⚠️ Profile Incomplete:</strong>
            <span style={{ color: '#78350f', marginLeft: '6px', fontSize: '0.9rem' }}>Generate your verified Work Authority / Civic ID.</span>
          </div>
          <Link to="/onboarding" style={{ background: '#d97706', color: 'white', padding: '6px 14px', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none' }}>
            Complete Setup →
          </Link>
        </div>
      )}

      {/* ─── PROFILE & WORK AUTHORITY SECTION ─── */}
      {user && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {/* Profile Card */}
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a', fontWeight: 700 }}>Profile Details</h3>
              <Link to="/onboarding?edit=true" style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600, textDecoration: 'none' }}>Edit</Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
              <div><span style={{ color: '#64748b' }}>Name:</span> <strong>{user.name}</strong></div>
              <div><span style={{ color: '#64748b' }}>City:</span> <strong>{user.city || userCity || 'Lucknow'}{user.locality ? `, ${user.locality}` : ''}</strong></div>
              <div><span style={{ color: '#64748b' }}>Phone:</span> <strong>{user.phone || 'Not added'}</strong></div>
              {user.qualification && <div><span style={{ color: '#64748b' }}>Qualification:</span> <strong style={{ color: '#2563eb' }}>🎓 {user.qualification}</strong></div>}
            </div>
          </div>

          {/* Work Authority / ID Card */}
          <div style={{ background: 'linear-gradient(145deg, #0f172a 0%, #1e293b 100%)', color: 'white', borderRadius: '14px', padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {isWorker ? 'Official Work Authority' : 'Civic Safety Credential'}
              </span>
              <span style={{ background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10b981', color: '#34d399', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800 }}>
                ✓ VERIFIED
              </span>
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.05rem', color: '#38bdf8', fontWeight: 700 }}>
              {user.workAuthority?.licenseNumber || `SAH-${Date.now().toString(36).toUpperCase()}`}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
              {user.workAuthority?.issuingAuthority || 'Sahayak Verified / Skill India'}
            </div>
            {isWorker && (
              <div style={{ marginTop: '10px', fontSize: '0.78rem', color: '#6ee7b7', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>⭐ Trust Score: <strong>{helperProfile?.trustScore || 50}/100</strong> ({helperProfile?.totalRatings || 0} reviews)</span>
                <button
                  onClick={() => handleOpenScanner()}
                  style={{ background: 'rgba(56, 189, 248, 0.15)', border: '1px solid #38bdf8', color: '#7dd3fc', padding: '3px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  📱 My QR Scanner
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── WORKER REVENUE & ANALYTICS (AGGREGATION PIPELINE) ─── */}
      {isWorker && (
        <div style={{ marginBottom: '28px' }}>
          {/* 4 Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '18px' }}>
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>Total Paid Revenue</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#065f46', marginTop: '4px' }}>
                ₹{(analytics?.overview?.totalRevenue ?? bookings.filter(isBookingPaid).reduce((sum, b) => sum + Number(b.finalPrice || b.agreedPrice || 0), 0)).toLocaleString()}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#047857', marginTop: '2px' }}>✅ Razorpay &amp; Completed Payouts</div>
            </div>

            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Payment Pending</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#92400e', marginTop: '4px' }}>
                ₹{(analytics?.overview?.pendingRevenue ?? bookings.filter(b => !isBookingPaid(b) && (b.status === 'in_progress' || b.status === 'confirmed')).reduce((sum, b) => sum + Number(b.agreedPrice || 0), 0)).toLocaleString()}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#b45309', marginTop: '2px' }}>⏳ Awaiting Customer Payment</div>
            </div>

            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Jobs Completed</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f172a', marginTop: '4px' }}>
                {analytics?.overview?.completedJobs ?? bookings.filter(b => b.status === 'completed').length}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>Avg: ₹{analytics?.overview?.avgJobValue || 350}/job</div>
            </div>

            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Active In-Progress</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#2563eb', marginTop: '4px' }}>
                {analytics?.overview?.inProgressJobs ?? bookings.filter(b => b.status === 'in_progress').length}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#2563eb', marginTop: '2px' }}>
                {analytics?.overview?.confirmedJobs ?? bookings.filter(b => b.status === 'confirmed').length} waiting to start
              </div>
            </div>
          </div>

          {/* Top 3 Customers */}
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a', fontWeight: 800 }}>⭐ Top 3 Valued Customers</h3>
              <span style={{ fontSize: '0.7rem', color: '#2563eb', background: '#eff6ff', padding: '3px 8px', borderRadius: '8px', fontWeight: 700 }}>Aggregation Pipeline</span>
            </div>
            {analytics?.topCustomers?.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                {analytics.topCustomers.map((cust, idx) => {
                  const badges = ['🥇 #1 Top Customer', '🥈 #2 Customer', '🥉 #3 Customer'];
                  return (
                    <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 800, color: '#0f172a' }}>{badges[idx]}</span>
                        <span style={{ color: '#059669', fontWeight: 800 }}>₹{(cust.totalSpent || 0).toLocaleString()} Paid</span>
                      </div>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{cust.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{cust.phone ? `📞 ${cust.phone}` : ''} {cust.city ? `• ${cust.city}` : ''}</div>
                      <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '8px' }}>Total Orders: <strong>{cust.totalJobs || 1}</strong> | Completed: <strong style={{ color: '#059669' }}>{cust.completedJobs || 1}</strong></div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>Your top 3 customers will automatically rank here once payments are received!</p>
            )}
          </div>

          {/* Daily Revenue Breakdown */}
          {analytics?.dailyRevenue?.length > 0 && (
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a', fontWeight: 700 }}>📅 Daily Revenue Breakdown</h3>
              <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
                {analytics.dailyRevenue.map((d, i) => (
                  <div key={i} style={{ minWidth: '120px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{d.date}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>₹{d.totalAmount.toLocaleString()}</div>
                    <div style={{ fontSize: '0.7rem', color: '#475569' }}>{d.jobsCount} job(s)</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── ALERT MSG ─── */}
      {alertMsg && (
        <div style={{ background: '#dcfce7', color: '#166534', border: '1px solid #86efac', padding: '12px 18px', borderRadius: '10px', marginBottom: '18px', fontWeight: 600 }}>
          {alertMsg}
        </div>
      )}

      {/* ─── FILTER TABS ─── */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', flexWrap: 'wrap' }}>
        {[
          { id: 'all', label: `All (${bookings.length})` },
          { id: 'completed', label: `Paid (${bookings.filter(isBookingPaid).length})` },
          { id: 'active', label: `In Progress (${bookings.filter(b => b.status === 'in_progress').length})` },
          { id: 'confirmed', label: `Unpaid (${bookings.filter(b => !isBookingPaid(b) && b.status !== 'disputed').length})` },
          { id: 'disputed', label: `Disputed (${bookings.filter(b => b.status === 'disputed').length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id)}
            style={{
              background: activeFilter === tab.id ? (isWorker ? '#059669' : '#0f172a') : '#f8fafc',
              color: activeFilter === tab.id ? 'white' : '#475569',
              border: activeFilter === tab.id ? 'none' : '1px solid #e2e8f0',
              padding: '6px 14px',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── ORDERS / BOOKINGS LIST ─── */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading work orders...</div>
      ) : filteredBookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
          <p style={{ color: '#64748b', margin: 0 }}>No orders found in this category.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredBookings.map((b) => {
            const customer = b.userId || {};
            const helperObj = b.helperId || {};
            const helperUser = helperObj.userId || {};
            const category = (b.requestId?.category || helperObj.categories?.[0] || 'General');
            const workDetail = b.requestId?.rawText || (b.isSOS ? '🚨 Emergency SOS Assistance' : 'Service Appointment');

            const isPaid = isBookingPaid(b);
            const isInProgress = b.status === 'in_progress';
            const isConfirmed = b.status === 'confirmed';

            return (
              <div key={b._id} style={{
                background: 'white',
                border: isPaid ? '1px solid #bbf7d0' : (isInProgress ? '1px solid #fde68a' : '1px solid #e2e8f0'),
                borderRadius: '14px',
                padding: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', fontWeight: 800 }}>
                      {isWorker ? (customer.name || 'Customer') : (helperUser.name || 'Helper')}
                    </h4>
                    <span style={{ background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                      {category}
                    </span>

                    {/* Job Status Badge */}
                    {b.status === 'completed' && <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800 }}>✓ Completed</span>}
                    {isInProgress && <span style={{ background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800 }}>⏳ In Progress</span>}
                    {isConfirmed && <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800 }}>Confirmed</span>}

                    {/* Payment Status Badge */}
                    {isPaid ? (
                      <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 800 }}>
                        ✅ Paid (₹{b.finalPrice || b.agreedPrice}){b.paymentMethod === 'razorpay' ? ' • Razorpay' : ''}
                      </span>
                    ) : (
                      <span style={{ background: '#fff1f2', color: '#be123c', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 800 }}>
                        💳 Payment Pending
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#334155', margin: '4px 0' }}>
                    <strong>Work:</strong> {workDetail}
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#64748b', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                    {isWorker && customer.phone && <span>📞 Contact: <a href={`tel:${customer.phone}`} style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>{customer.phone}</a></span>}
                    <span>💰 Amount: <strong>₹{b.agreedPrice}</strong></span>
                    <span>📅 Date: <strong>{b.scheduledAt ? new Date(b.scheduledAt).toLocaleDateString() : 'Immediate'}</strong></span>
                    {b.razorpayPaymentId && <span style={{ color: '#0369a1', fontFamily: 'monospace' }}>ID: {b.razorpayPaymentId}</span>}
                    {b.rating && <span style={{ color: '#d97706', fontWeight: 700 }}>⭐ Rating: {b.rating}/5</span>}
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {/* WORKER ACTIONS */}
                  {isWorker && isConfirmed && (
                    <button onClick={() => handleAcceptJob(b._id)} style={{ background: '#2563eb', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                      Accept Job
                    </button>
                  )}
                  {isWorker && !isPaid && b.status !== 'disputed' && (
                    <button
                      onClick={() => handleOpenScanner(b)}
                      style={{ background: '#1e293b', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                    >
                      📱 Show Scanner
                    </button>
                  )}
                  {isWorker && isInProgress && (
                    <button onClick={() => handleCompleteJob(b._id, b.agreedPrice)} style={{ background: '#059669', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                      {isPaid ? '✓ Mark Completed' : '✓ Mark Completed & Paid'}
                    </button>
                  )}

                  {/* REQUESTER ACTIONS */}
                  {isRequester && !isPaid && b.status !== 'cancelled' && b.status !== 'disputed' && (
                    <button
                      onClick={() => handlePayWithRazorpay(b)}
                      disabled={payingBookingId === b._id}
                      style={{
                        background: '#2563eb',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        cursor: payingBookingId === b._id ? 'wait' : 'pointer',
                      }}
                    >
                      {payingBookingId === b._id ? 'Opening Razorpay...' : `💳 Pay ₹${b.agreedPrice} (Razorpay)`}
                    </button>
                  )}
                  {isRequester && b.status === 'completed' && !b.rating && (
                    <button onClick={() => setRatingBooking(b)} style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '8px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                      ⭐ Rate
                    </button>
                  )}
                  {isRequester && b.status === 'completed' && !b.priceMismatchReported && (
                    <button onClick={() => setDisputeBooking(b)} style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', padding: '8px 12px', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                      Dispute Price
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── WORKER QR PAYMENT SCANNER MODAL ─── */}
      {scannerOpen && (
        <div onClick={() => setScannerOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'white', borderRadius: '18px', maxWidth: '420px', width: '100%', padding: '24px', textAlign: 'center', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, color: '#0f172a', fontWeight: 800 }}>📱 Receive Payment (Scanner)</h3>
              <button onClick={() => setScannerOpen(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', width: '30px', height: '30px', cursor: 'pointer', fontWeight: 700 }}>✕</button>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 14px' }}>
              Show this QR code to {scannerCustomer || 'the requester'} to scan with Razorpay, GPay, PhonePe, or Paytm.
            </p>

            {/* QR Code Box */}
            <div style={{ background: '#f8fafc', border: '2px dashed #cbd5e1', borderRadius: '16px', padding: '18px', display: 'inline-block', marginBottom: '14px' }}>
              {scannerData?.upiUri ? (
                <QRCodeSVG value={scannerData.upiUri} size={200} level="M" includeMargin />
              ) : (
                <div style={{ width: '200px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                  Generating QR...
                </div>
              )}
              <div style={{ marginTop: '8px', fontWeight: 800, color: '#0f172a', fontSize: '1.05rem' }}>
                {scannerAmount ? `Amount: ₹${scannerAmount}` : 'Any Amount'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#059669', fontFamily: 'monospace', fontWeight: 700 }}>
                UPI: {scannerData?.upiId || 'Loading...'}
              </div>
            </div>

            {/* Amount Adjuster */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' }}>
              <input
                type="number"
                placeholder="Enter Amount ₹ (optional)"
                value={scannerAmount}
                onChange={(e) => handleRefreshQR(e.target.value)}
                style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              />
              <button
                type="button"
                onClick={() => { fetchBookings(); fetchWorkerAnalytics(); }}
                style={{ background: '#059669', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                🔄 Check Paid
              </button>
            </div>

            {/* Save Custom UPI ID */}
            <form onSubmit={handleSaveUpi} style={{ display: 'flex', gap: '6px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
              <input
                type="text"
                placeholder="Your UPI ID (e.g. 9876543210@ybl)"
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              />
              <button
                type="submit"
                disabled={savingUpi}
                style={{ background: '#1e293b', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                {savingUpi ? 'Saving...' : 'Save UPI'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ─── RAZORPAY CHECKOUT MODAL (TEST / DEMO FALLBACK) ─── */}
      {rzpDemoModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: 'white', borderRadius: '16px', maxWidth: '400px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)' }}>
            {/* Razorpay style blue header */}
            <div style={{ background: '#1d4ed8', color: 'white', padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>Razorpay Secure Checkout</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>Sahayak Services</div>
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900 }}>₹{rzpDemoModal.amount}</div>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '12px', fontFamily: 'monospace' }}>
                Order ID: {rzpDemoModal.order.id}
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Select Payment Method:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
                {[
                  { id: 'razorpay', label: '💳 Razorpay (UPI / Cards / Netbanking)' },
                  { id: 'upi_qr', label: '📱 Scan Worker UPI QR (GPay / PhonePe)' },
                ].map((m) => (
                  <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', borderRadius: '8px', border: demoPayMethod === m.id ? '2px solid #2563eb' : '1px solid #e2e8f0', cursor: 'pointer', fontSize: '0.86rem', fontWeight: 600 }}>
                    <input
                      type="radio"
                      name="payMethod"
                      checked={demoPayMethod === m.id}
                      onChange={() => setDemoPayMethod(m.id)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setRzpDemoModal(null)}
                  style={{ flex: 1, padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', background: '#f8fafc', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDemoPayConfirm}
                  disabled={verifyingPay}
                  style={{ flex: 1, padding: '10px', border: 'none', borderRadius: '8px', background: '#059669', color: 'white', fontWeight: 800, cursor: 'pointer' }}
                >
                  {verifyingPay ? 'Verifying...' : `Pay ₹${rzpDemoModal.amount} Now`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── RATING MODAL ─── */}
      {ratingBooking && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '400px', width: '100%', padding: '20px' }}>
            <h3 style={{ margin: '0 0 8px' }}>Rate Experience</h3>
            <form onSubmit={handleRatingSubmit}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', fontSize: '1.8rem', cursor: 'pointer', marginBottom: '12px' }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <span key={s} onClick={() => setStars(s)} style={{ color: s <= stars ? '#f59e0b' : '#cbd5e1' }}>★</span>
                ))}
              </div>
              <textarea
                rows={3}
                placeholder="Write feedback..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', marginBottom: '14px', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setRatingBooking(null)} style={{ flex: 1, padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#f8fafc', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '8px', border: 'none', borderRadius: '6px', background: '#059669', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── PRICE DISPUTE MODAL ─── */}
      {disputeBooking && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '400px', width: '100%', padding: '20px' }}>
            <h3 style={{ margin: '0 0 8px', color: '#b91c1c' }}>Report Price Dispute</h3>
            <form onSubmit={handleDisputeSubmit}>
              <input
                type="number"
                required
                placeholder="Actual amount charged (₹)"
                value={reportedPrice}
                onChange={(e) => setReportedPrice(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', marginBottom: '10px', boxSizing: 'border-box' }}
              />
              <textarea
                rows={3}
                required
                placeholder="What happened?"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', marginBottom: '14px', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setDisputeBooking(null)} style={{ flex: 1, padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#f8fafc', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '8px', border: 'none', borderRadius: '6px', background: '#dc2626', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Report</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
