import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

export const POPULAR_CITIES = [
  'Haryana',
  'UP',
  'Chandigarh',
  'Delhi',
  'Noida',
  'Gurugram',
  'Lucknow',
  'Kanpur',
  'Mumbai',
  'Bengaluru',
  'Pune',
  'Hyderabad',
  'Jaipur',
  'Kolkata',
  'Ahmedabad',
  'Patna',
];

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userCity, setUserCityState] = useState(() => localStorage.getItem('sahayak_city') || '');
  const [userLocality, setUserLocalityState] = useState(() => localStorage.getItem('sahayak_locality') || '');
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initialize from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('sahayak_user');
    const token = localStorage.getItem('sahayak_access_token') || localStorage.getItem('sahayak_token');
    if (savedUser && token) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        if (parsed.city) {
          setUserCityState(parsed.city);
          localStorage.setItem('sahayak_city', parsed.city);
        }
        if (parsed.locality) {
          setUserLocalityState(parsed.locality);
          localStorage.setItem('sahayak_locality', parsed.locality);
        }
      } catch (err) {
        console.warn('Failed to parse saved user:', err);
      }
    }
    setLoading(false);

    // Listen to session expired event from API interceptor
    const handleSessionExpired = () => {
      setUser(null);
    };
    window.addEventListener('sahayak:session_expired', handleSessionExpired);
    return () => window.removeEventListener('sahayak:session_expired', handleSessionExpired);
  }, []);

  // Update selected city & persist
  const setUserCity = (city) => {
    const cleanCity = city ? city.trim() : '';
    setUserCityState(cleanCity);
    if (cleanCity) {
      localStorage.setItem('sahayak_city', cleanCity);
    } else {
      localStorage.removeItem('sahayak_city');
    }

    if (user) {
      const updatedUser = { ...user, city: cleanCity };
      setUser(updatedUser);
      localStorage.setItem('sahayak_user', JSON.stringify(updatedUser));
      // Sync with backend asynchronously
      api.patch('/auth/location', { city: cleanCity }).catch((e) => {
        console.warn('Could not sync city to server:', e?.message);
      });
    }
  };

  // Update selected locality & persist
  const setUserLocality = (locality) => {
    const cleanLocality = locality ? locality.trim() : '';
    setUserLocalityState(cleanLocality);
    if (cleanLocality) {
      localStorage.setItem('sahayak_locality', cleanLocality);
    } else {
      localStorage.removeItem('sahayak_locality');
    }

    if (user) {
      const updatedUser = { ...user, locality: cleanLocality };
      setUser(updatedUser);
      localStorage.setItem('sahayak_user', JSON.stringify(updatedUser));
      api.patch('/auth/location', { locality: cleanLocality }).catch((e) => {
        console.warn('Could not sync locality to server:', e?.message);
      });
    }
  };

  const saveAuthSession = (data) => {
    const userData = data.user;
    const accessToken = data.accessToken || data.token;
    const refreshToken = data.refreshToken;

    setUser(userData);
    localStorage.setItem('sahayak_user', JSON.stringify(userData));
    localStorage.setItem('sahayak_token', accessToken);
    localStorage.setItem('sahayak_access_token', accessToken);
    if (refreshToken) {
      localStorage.setItem('sahayak_refresh_token', refreshToken);
    }

    if (userData.city) {
      setUserCityState(userData.city);
      localStorage.setItem('sahayak_city', userData.city);
    }
    if (userData.locality) {
      setUserLocalityState(userData.locality);
      localStorage.setItem('sahayak_locality', userData.locality);
    }
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      saveAuthSession(res.data);
      return res.data;
    }
    throw new Error(res.data.message || 'Login failed');
  };

  const loginWithGoogle = async (payload) => {
    const res = await api.post('/auth/google', payload);
    if (res.data.success) {
      saveAuthSession(res.data);
      return res.data;
    }
    throw new Error(res.data.message || 'Google login failed');
  };

  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.data.success) {
      saveAuthSession(res.data);
      return res.data;
    }
    throw new Error(res.data.message || 'Registration failed');
  };

  const completeOnboarding = async (profileData) => {
    const res = await api.patch('/auth/onboard', profileData);
    if (res.data.success) {
      const updatedUser = res.data.user;
      setUser(updatedUser);
      localStorage.setItem('sahayak_user', JSON.stringify(updatedUser));
      if (updatedUser.city) {
        setUserCityState(updatedUser.city);
        localStorage.setItem('sahayak_city', updatedUser.city);
      }
      return res.data;
    }
    throw new Error(res.data.message || 'Onboarding failed');
  };

  const logout = () => {
    api.post('/auth/logout').catch(() => {});
    setUser(null);
    localStorage.removeItem('sahayak_user');
    localStorage.removeItem('sahayak_token');
    localStorage.removeItem('sahayak_access_token');
    localStorage.removeItem('sahayak_refresh_token');
    // keep city preference in localStorage so guest experience remains smooth
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userCity,
        userLocality,
        setUserCity,
        setUserLocality,
        isCityModalOpen,
        setIsCityModalOpen,
        POPULAR_CITIES,
        loading,
        login,
        loginWithGoogle,
        register,
        completeOnboarding,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
