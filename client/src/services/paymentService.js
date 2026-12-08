import api from './api';

export const paymentService = {
  createOrder: async (bookingId) => {
    const res = await api.post('/payments/create-order', { bookingId });
    return res.data;
  },
  verifyPayment: async (payload) => {
    const res = await api.post('/payments/verify', payload);
    return res.data;
  },
  getWorkerQR: async ({ amount = 0, bookingId = '' } = {}) => {
    const res = await api.get('/payments/worker-qr', {
      params: { amount, bookingId },
    });
    return res.data;
  },
  updateWorkerUpi: async (upiId) => {
    const res = await api.patch('/payments/upi', { upiId });
    return res.data;
  },
};
