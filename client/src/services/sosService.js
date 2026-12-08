import api from './api';

export const sosService = {
  triggerSOS: async (data) => {
    const res = await api.post('/requests', { ...data, isSOS: true, urgency: 5 });
    return res.data;
  },
};

