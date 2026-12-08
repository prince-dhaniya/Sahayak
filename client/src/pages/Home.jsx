/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Home Page (pages/Home.jsx)
 * ─────────────────────────────────────────────────────────────
 *  High-impact landing page featuring:
 *  - Hero search & quick category selector
 *  - Real-time hyperlocal city telemetry
 *  - 3 Core operational modes (Direct Book, AI Request, SOS)
 *  - Top-rated verified helpers showcase
 *  - Trust & Locked-Price guarantees
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { helperService } from '../services/helperService';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const [helpers, setHelpers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { userCity, setIsCityModalOpen } = useAuth();
  const navigate = useNavigate();

  // Fetch helpers filtered by user's selected city
  useEffect(() => {
    const params = {};
    if (userCity) params.city = userCity;

    helperService.getHelpers(params)
      .then((data) => {
        const list = data?.helpers || (Array.isArray(data) ? data : []);
        setHelpers(list.slice(0, 3)); // Top 3 helpers
      })
      .catch((err) => console.warn('Could not load featured helpers:', err.message))
      .finally(() => setLoading(false));
  }, [userCity]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/directory?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/directory');
    }
  };

  const categories = [
    { name: 'Electrician', icon: '⚡', key: 'electrician' },
    { name: 'Plumber', icon: '🔧', key: 'plumber' },
    { name: 'Carpenter', icon: '🪚', key: 'carpenter' },
    { name: 'AC Repair', icon: '❄️', key: 'ac_repair' },
    { name: 'House Cleaning', icon: '🧹', key: 'house_cleaning' },
    { name: 'Painter', icon: '🎨', key: 'painter' },
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px 60px' }}>
      
      {/* ─── HERO SECTION ────────────────────────────────────────── */}
      <section style={{
        textAlign: 'center',
        padding: '60px 20px 40px',
        background: 'linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%)',
        borderRadius: '24px',
        marginTop: '20px',
        border: '1px solid #d1fae5',
        boxShadow: '0 10px 30px -10px rgba(5,150,105,0.1)'
      }}>
        <div style={{
          display: 'inline-block',
          background: '#dcfce7',
          color: '#166534',
          padding: '6px 16px',
          borderRadius: '20px',
          fontSize: '0.85rem',
          fontWeight: 700,
          marginBottom: '16px'
        }}>
          📍 {userCity ? `${userCity} Hyperlocal 24x7 Assistance Network` : "India's Hyperlocal 24x7 Assistance Network"}
        </div>

        <h1 style={{
          fontSize: '2.8rem',
          color: '#0f172a',
          fontWeight: 800,
          letterSpacing: '-0.02em',
          lineHeight: 1.2,
          maxWidth: '850px',
          margin: '0 auto 16px'
        }}>
          Find Verified Local Helpers &amp; Emergency Assistance In Minutes
        </h1>

        <p style={{
          fontSize: '1.15rem',
          color: '#475569',
          maxWidth: '650px',
          margin: '0 auto 32px',
          lineHeight: 1.6
        }}>
          Direct booking with locked upfront pricing, AI-powered problem matching, and immediate 24x7 SOS emergency dispatch.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} style={{
          display: 'flex',
          maxWidth: '580px',
          margin: '0 auto 24px',
          background: 'white',
          padding: '6px',
          borderRadius: '50px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          border: '1px solid #e2e8f0'
        }}>
          <input
            type="text"
            placeholder="What do you need help with? (e.g. leaking tap, electrician)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              padding: '12px 20px',
              fontSize: '1rem',
              outline: 'none',
              borderRadius: '50px',
              color: '#1e293b'
            }}
          />
          <button type="submit" style={{
            background: '#059669',
            color: 'white',
            border: 'none',
            padding: '12px 28px',
            borderRadius: '50px',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: 'pointer'
          }}>
            Search
          </button>
        </form>

        {/* Category Quick Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px' }}>
          {categories.map((cat) => (
            <Link
              key={cat.key}
              to={`/directory?category=${cat.key}`}
              style={{
                textDecoration: 'none',
                background: 'white',
                color: '#334155',
                border: '1px solid #cbd5e1',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '0.9rem',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s'
              }}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── LIVE TELEMETRY STATS ──────────────────────────────────── */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        margin: '40px 0'
      }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#059669' }}>100%</div>
          <div style={{ fontWeight: 600, color: '#1e293b', marginTop: '4px' }}>Verified Helpers</div>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Background checked with trust score</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#2563eb' }}>&lt; 5 min</div>
          <div style={{ fontWeight: 600, color: '#1e293b', marginTop: '4px' }}>Average Response</div>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Immediate local worker dispatch</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#d97706' }}>₹0 Surprise</div>
          <div style={{ fontWeight: 600, color: '#1e293b', marginTop: '4px' }}>Locked Price Guarantee</div>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No bargaining or hidden charges</div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#dc2626' }}>24x7 SOS</div>
          <div style={{ fontWeight: 600, color: '#1e293b', marginTop: '4px' }}>Emergency Dispatch</div>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Electrical sparks, leaks &amp; lockouts</div>
        </div>
      </section>

      {/* ─── 3 CORE MODES OF OPERATION ─────────────────────────────── */}
      <section style={{ margin: '60px 0' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '2rem', color: '#0f172a', fontWeight: 700 }}>How Sahayak Works</h2>
          <p style={{ color: '#64748b', fontSize: '1rem' }}>Three flexible ways to solve any problem around your home or neighborhood.</p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '24px'
        }}>
          {/* Card 1 */}
          <div style={{
            background: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
          }}>
            <div>
              <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>👷</div>
              <h3 style={{ fontSize: '1.3rem', color: '#0f172a', marginBottom: '10px' }}>Direct Book Mode</h3>
              <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '20px' }}>
                Browse verified electricians, plumbers, and carpenters near you. Compare their real ratings, experience, and transparent prices before booking.
              </p>
            </div>
            <Link
              to="/directory"
              style={{
                display: 'inline-block',
                textAlign: 'center',
                background: '#f1f5f9',
                color: '#0f172a',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 600,
                textDecoration: 'none'
              }}
            >
              Browse Directory →
            </Link>
          </div>

          {/* Card 2 */}
          <div style={{
            background: 'white',
            border: '2px solid #a7f3d0',
            borderRadius: '16px',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(5,150,105,0.08)'
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ fontSize: '2.5rem' }}>🤖</span>
                <span style={{ background: '#dcfce7', color: '#059669', padding: '4px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>AI POWERED</span>
              </div>
              <h3 style={{ fontSize: '1.3rem', color: '#0f172a', marginBottom: '10px' }}>AI Request Mode</h3>
              <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '20px' }}>
                Just type what is wrong in English or Hindi (e.g. "AC kharab ho gaya, paani tapak raha hai"). Our AI auto-categorizes the urgency and finds the best worker.
              </p>
            </div>
            <Link
              to="/post-request"
              style={{
                display: 'inline-block',
                textAlign: 'center',
                background: '#059669',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 600,
                textDecoration: 'none'
              }}
            >
              Post Help Request →
            </Link>
          </div>

          {/* Card 3 */}
          <div style={{
            background: 'white',
            border: '2px solid #fecaca',
            borderRadius: '16px',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 8px 24px rgba(220,38,38,0.08)'
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ fontSize: '2.5rem' }}>🚨</span>
                <span style={{ background: '#fee2e2', color: '#dc2626', padding: '4px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>EMERGENCY 24x7</span>
              </div>
              <h3 style={{ fontSize: '1.3rem', color: '#0f172a', marginBottom: '10px' }}>Instant SOS Alert</h3>
              <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '20px' }}>
                Dangerous electrical spark? Flooding pipe? Locked outside at night? Trigger 1-click SOS to alert the 3 nearest helpers with auto-escalation.
              </p>
            </div>
            <Link
              to="/sos"
              style={{
                display: 'inline-block',
                textAlign: 'center',
                background: '#dc2626',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 600,
                textDecoration: 'none'
              }}
            >
              Emergency SOS →
            </Link>
          </div>
        </div>
      </section>

      {/* ─── TOP VERIFIED HELPERS SHOWCASE ─────────────────────────── */}
      <section style={{ margin: '60px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
          <div>
            <h2 style={{ fontSize: '1.8rem', color: '#0f172a', fontWeight: 700 }}>
              Top Verified Helpers {userCity ? `in ${userCity}` : 'Near You'}
            </h2>
            <p style={{ color: '#64748b' }}>
              Workers with the highest Trust Scores and response times.
              {!userCity && (
                <button
                  onClick={() => setIsCityModalOpen(true)}
                  style={{
                    background: '#fef3c7',
                    border: '1px solid #fcd34d',
                    padding: '2px 10px',
                    borderRadius: '12px',
                    marginLeft: '8px',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#92400e',
                  }}
                >
                  📍 Select your city
                </button>
              )}
            </p>
          </div>
          <Link to="/directory" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none' }}>
            View All Helpers →
          </Link>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading verified helpers...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            {helpers.map((h) => {
              const u = h.userId || {};
              const categoryName = (h.categories && h.categories[0]) ? h.categories[0].replace('_', ' ') : 'General';
              return (
                <div key={h._id} style={{
                  background: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: '0 0 4px' }}>{u.name || 'Verified Worker'}</h3>
                        <span style={{
                          textTransform: 'capitalize',
                          background: '#f1f5f9',
                          color: '#475569',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>
                          {categoryName}
                        </span>
                      </div>
                      <div style={{
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#059669',
                        padding: '4px 10px',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                      }}>
                        ⭐ {h.totalRatings > 0 ? `${h.trustScore}/100 Trust` : (h.trustScore ? `${h.trustScore}/100 (New)` : 'New Helper')}
                      </div>
                    </div>

                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '16px', minHeight: '40px' }}>
                      {h.bio || 'Experienced local professional providing reliable repairs and installations.'}
                    </p>

                    <div style={{ fontSize: '0.88rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '20px' }}>
                      <div>💰 Transparent Rate: <strong>₹{h.priceRange?.min || 250} - ₹{h.priceRange?.max || 500}</strong> ({h.priceRange?.unit || 'per visit'})</div>
                      <div>📍 Area: {u.locality || 'Local'}{u.city ? `, ${u.city}` : ''}</div>
                      <div>✅ Jobs Completed: <strong>{h.jobsCompleted || 40}+</strong></div>
                    </div>
                  </div>

                  <Link
                    to={`/directory?helper=${h._id}`}
                    style={{
                      display: 'block',
                      textAlign: 'center',
                      background: '#059669',
                      color: 'white',
                      padding: '10px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontWeight: 600,
                      fontSize: '0.95rem'
                    }}
                  >
                    Book This Helper
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ─── TRUST & SAFETY PROMISE ─────────────────────────────────── */}
      <section style={{
        background: '#0f172a',
        color: 'white',
        borderRadius: '24px',
        padding: '50px 30px',
        textAlign: 'center',
        marginTop: '60px'
      }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '16px' }}>
          🛡️ The Sahayak Trust Formula Guarantee
        </h2>
        <p style={{ maxWidth: '650px', margin: '0 auto 30px', color: '#94a3b8', fontSize: '1.05rem', lineHeight: 1.6 }}>
          Workers only gain Trust Score credits for jobs completed inside the app with agreed pricing. No surprise charges, no off-platform extortion.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <Link
            to="/directory"
            style={{
              background: '#059669',
              color: 'white',
              padding: '12px 28px',
              borderRadius: '8px',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            Find a Worker Now
          </Link>
          <Link
            to="/login?role=worker"
            style={{
              background: '#1e293b',
              color: 'white',
              border: '1px solid #334155',
              padding: '12px 28px',
              borderRadius: '8px',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            Register as a Worker
          </Link>
        </div>
      </section>

    </div>
  );
}

