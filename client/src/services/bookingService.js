import api from './api';

export const bookingService = {
  createBooking: async (data) => {
    const res = await api.post('/bookings', data);
    return res.data;
  },
  getBookings: async () => {
    const res = await api.get('/bookings');
    return res.data;
  },
  acceptBooking: async (id) => {
    const res = await api.patch(`/bookings/${id}/accept`);
    return res.data;
  },
  completeBooking: async (id, finalPrice) => {
    const res = await api.patch(`/bookings/${id}/complete`, { finalPrice });
    return res.data;
  },
  rateBooking: async (id, rating, review) => {
    const res = await api.patch(`/bookings/${id}/rate`, { rating, review });
    return res.data;
  },
  reportPriceMismatch: async (id, reportedPrice, reason) => {
    const res = await api.post(`/bookings/${id}/report-price`, { reportedPrice, reason });
    return res.data;
  },
  getWorkerAnalytics: async () => {
    const res = await api.get('/bookings/worker/analytics');
    return res.data;
  },
};

