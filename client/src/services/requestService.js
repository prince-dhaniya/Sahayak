import api from './api';

export const requestService = {
  createRequest: async (data) => {
    const res = await api.post('/requests', data);
    return res.data;
  },
  getRequests: async (params = {}) => {
    const res = await api.get('/requests', { params });
    return res.data;
  },
  getRequest: async (id) => {
    const res = await api.get(`/requests/${id}`);
    return res.data;
  },
  cancelRequest: async (id) => {
    const res = await api.delete(`/requests/${id}`);
    return res.data;
  },
};

