import api from './api';

export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  googleLogin: async (payload) => {
    const res = await api.post('/auth/google', payload);
    return res.data;
  },
  getGoogleConfig: async () => {
    const res = await api.get('/auth/google/config');
    return res.data;
  },
  register: async (data) => {
    const res = await api.post('/auth/register', data);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

