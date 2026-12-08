import api from './api';

export const helperService = {
  getHelpers: async (params = {}) => {
    const res = await api.get('/helpers', { params });
    return res.data;
  },
  getHelper: async (id) => {
    const res = await api.get(`/helpers/${id}`);
    return res.data;
  },
  updateHelper: async (id, data) => {
    const res = await api.patch(`/helpers/${id}`, data);
    return res.data;
  },
};

