/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Simple Login / Create Account + Google Auth Page
 * ─────────────────────────────────────────────────────────────
 *  Supports Email/Password login & registration + Google Auth.
 *  Stores user record in MongoDB and redirects to Onboarding or Dashboard.
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Google Auth state
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const googleBtnRef = useRef(null);

  const { login, loginWithGoogle, register, user } = useAuth();
  const navigate = useNavigate();

  // If already logged in, redirect
  useEffect(() => {
    if (user) {
      navigate(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    }
  }, [user, navigate]);

  // Fetch Google Client ID config from backend
  useEffect(() => {
    authService.getGoogleConfig()
      .then((res) => {
        if (res?.clientId) setGoogleClientId(res.clientId);
      })
      .catch(() => {});
  }, []);

  // Initialize official Google Sign-In button if GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current || !window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        setErrorMsg('');
        setLoading(true);
        try {
          const data = await loginWithGoogle({ credential: response.credential });
          navigate(data.user?.onboardingCompleted ? '/dashboard' : '/onboarding');
        } catch (err) {
          setErrorMsg(err.response?.data?.message || err.message || 'Google authentication failed');
        } finally {
          setLoading(false);
        }
      },
    });

    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: 'outline',
      size: 'large',
      width: 360,
      text: 'continue_with',
    });
  }, [googleClientId, loginWithGoogle, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isLogin && !name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const data = await login(email, password);
        navigate(data.user?.onboardingCompleted ? '/dashboard' : '/onboarding');
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
        navigate('/onboarding');
      }
    } catch (err) {
      if (err.message === 'Network Error' || !err.response) {
        setErrorMsg('Cannot connect to server. Please make sure the backend is running on http://localhost:5000');
      } else {
        setErrorMsg(err.response?.data?.message || err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  // Dev/Demo Google Auth submission (when GOOGLE_CLIENT_ID is not set in .env)
  const handleDevGoogleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!googleEmail.trim()) {
      setErrorMsg('Please enter your Google email address.');
      return;
    }
    setLoading(true);
    try {
      const data = await loginWithGoogle({
        demoUser: {
          name: googleName.trim() || googleEmail.split('@')[0],
          email: googleEmail.trim(),
        },
      });
      setShowGoogleModal(false);
      navigate(data.user?.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🛠️</div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>Sahayak</h1>
          <p style={{ color: '#64748b', fontSize: '0.95rem', margin: 0 }}>24×7 Hyperlocal Help & Worker Network</p>
        </div>

        {/* Card */}
        <div style={{
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '30px 28px',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.06)',
        }}>

          {/* Toggle */}
          <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '10px', padding: '4px', marginBottom: '22px' }}>
            {['Login', 'Create Account'].map((label, i) => {
              const active = i === 0 ? isLogin : !isLogin;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => { i === 0 ? setIsLogin(true) : setIsLogin(false); setErrorMsg(''); }}
                  style={{
                    flex: 1,
                    background: active ? 'white' : 'transparent',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: active ? '#0f172a' : '#64748b',
                    cursor: 'pointer',
                    boxShadow: active ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
            {isLogin ? 'Welcome Back' : 'Get Started'}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginBottom: '18px' }}>
            {isLogin ? 'Sign in to access your dashboard and bookings.' : 'Create your account or continue with Google.'}
          </p>

          {/* Error */}
          {errorMsg && (
            <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5', padding: '10px 14px', borderRadius: '8px', fontSize: '0.88rem', marginBottom: '16px' }}>
              {errorMsg}
            </div>
          )}

          {/* Google Sign-In Section */}
          <div style={{ marginBottom: '18px' }}>
            {googleClientId ? (
              <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center' }} />
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => { setErrorMsg(''); setShowGoogleModal(true); }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  background: '#ffffff',
                  color: '#1e293b',
                  border: '1px solid #cbd5e1',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 600 }}>OR WITH EMAIL</span>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!isLogin && (
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Email Address</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Password</label>
              <input
                type="password"
                required
                placeholder={isLogin ? '••••••••' : 'Minimum 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                background: loading ? '#94a3b8' : '#059669',
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: '4px',
              }}
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In →' : 'Create Account →')}
            </button>
          </form>

          {/* Switch prompt */}
          <p style={{ textAlign: 'center', fontSize: '0.88rem', color: '#64748b', marginTop: '20px' }}>
            {isLogin ? (
              <>Don't have an account?{' '}
                <span onClick={() => { setIsLogin(false); setErrorMsg(''); }} style={{ color: '#059669', fontWeight: 700, cursor: 'pointer' }}>Create one</span>
              </>
            ) : (
              <>Already registered?{' '}
                <span onClick={() => { setIsLogin(true); setErrorMsg(''); }} style={{ color: '#059669', fontWeight: 700, cursor: 'pointer' }}>Sign in</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* ─── GOOGLE SIGN-IN MODAL (DEV / NO CLIENT_ID FALLBACK) ─── */}
      {showGoogleModal && (
        <div onClick={() => setShowGoogleModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'white', borderRadius: '16px', maxWidth: '400px', width: '100%', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Sign in with Google</h3>
              <button onClick={() => setShowGoogleModal(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', width: '30px', height: '30px', cursor: 'pointer', fontWeight: 700 }}>✕</button>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 14px' }}>
              Enter your Google account details to sign in and save your profile to the database.
            </p>
            <form onSubmit={handleDevGoogleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                required
                placeholder="Google Full Name (e.g. Prince Sharma)"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.9rem' }}
              />
              <input
                type="email"
                required
                placeholder="Gmail Address (e.g. prince@gmail.com)"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.9rem' }}
              />
              <button
                type="submit"
                disabled={loading}
                style={{ background: '#2563eb', color: 'white', border: 'none', padding: '11px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}
              >
                {loading ? 'Signing in...' : 'Continue with Google Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
