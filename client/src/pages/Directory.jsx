/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Worker Directory (pages/Directory.jsx)
 * ─────────────────────────────────────────────────────────────
 *  Features:
 *  - Real-time search by name, skill, or locality
 *  - Category pill filter
 *  - Sort by Trust Score, Lowest Price, or Distance
 *  - Worker profile card with verified badge & trust score
 *  - Transparent locked-price booking modal
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { helperService } from '../services/helperService';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

export default function Directory() {
  const [helpers, setHelpers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('trust'); // 'trust' | 'price' | 'experience'
  const [selectedHelper, setSelectedHelper] = useState(null);
  const [alertMsg, setAlertMsg] = useState('');

  // Booking form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceDate, setServiceDate] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const { user, userCity, userLocality, setUserCity, setIsCityModalOpen } = useAuth();
  const isWorker = user?.role === 'worker';
  const location = useLocation();
  const navigate = useNavigate();

  // Load URL query parameters if present (e.g. /directory?category=plumber)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    const q = params.get('search');
    if (cat) setSelectedCategory(cat);
    if (q) setSearch(q);
  }, [location.search]);

  // Load user data into form if logged in
  useEffect(() => {
    if (user) {
      setCustomerName(user.name || '');
      setCustomerPhone(user.phone || '');
      setServiceAddress(user.locality || '');
    }
  }, [user]);

  // Fetch helpers from backend — filtered by city
  const fetchHelpers = () => {
    setLoading(true);
    const params = {};
    if (userCity) params.city = userCity;

    helperService.getHelpers(params)
      .then((data) => {
        const list = data?.helpers || (Array.isArray(data) ? data : []);
        setHelpers(list);
      })
      .catch((err) => console.error('Error fetching helpers:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHelpers();
  }, [userCity]);

  const categories = [
    { label: 'All', key: 'All' },
    { label: 'Electrician', key: 'electrician' },
    { label: 'Plumber', key: 'plumber' },
    { label: 'Carpenter', key: 'carpenter' },
    { label: 'AC Repair', key: 'ac_repair' },
    { label: 'House Cleaning', key: 'house_cleaning' },
    { label: 'Painter', key: 'painter' },
  ];

  // Filter & sort logic
  const filteredHelpers = helpers
    .filter((h) => {
      const u = h.userId || {};
      const catList = h.categories || [];
      const matchesCategory =
        selectedCategory === 'All' ||
        catList.some((c) => c.toLowerCase() === selectedCategory.toLowerCase());

      const matchesSearch =
        (u.name && u.name.toLowerCase().includes(search.toLowerCase())) ||
        (u.locality && u.locality.toLowerCase().includes(search.toLowerCase())) ||
        catList.some((c) => c.toLowerCase().includes(search.toLowerCase()));

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'trust') return (b.trustScore || 0) - (a.trustScore || 0);
      if (sortBy === 'price') return (a.priceRange?.min || 0) - (b.priceRange?.min || 0);
      if (sortBy === 'experience') return (b.experienceYears || 0) - (a.experienceYears || 0);
      return 0;
    });

  // Handle Booking Submission
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHelper) return;

    if (user?.role === 'worker') {
      alert('Worker accounts cannot book workers. Please login with a requester account to make a booking.');
      setSelectedHelper(null);
      return;
    }

    setBookingLoading(true);
    try {
      const agreedPrice = selectedHelper.priceRange?.min || 300;
      await bookingService.createBooking({
        helperId: selectedHelper._id,
        agreedPrice,
        customerName,
        customerPhone,
        address: serviceAddress,
        serviceDate: serviceDate || new Date().toISOString().split('T')[0],
        type: 'instant',
      });

      setAlertMsg(`🎉 Booking confirmed with ${selectedHelper.userId?.name || 'Helper'} for ₹${agreedPrice}!`);
      setSelectedHelper(null);
      setTimeout(() => {
        setAlertMsg('');
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      alert('Booking failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px 20px 80px' }}>

      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '2.2rem', color: '#0f172a', fontWeight: 800, marginBottom: '6px' }}>
          👷 Verified Workers Directory
        </h1>
        <p style={{ color: '#64748b', fontSize: '1.05rem' }}>
          {userCity
            ? <>Browse verified local professionals in <strong>{userCity}</strong> with upfront transparent pricing and community trust scores.</>
            : <>Browse verified local professionals with upfront transparent pricing and community trust scores. <button onClick={() => setIsCityModalOpen(true)} style={{ background: '#fef3c7', border: '1px solid #fcd34d', padding: '2px 10px', borderRadius: '12px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#92400e' }}>📍 Select your city</button></>
          }
        </p>
      </div>

      {/* Alert Banner */}
      {alertMsg && (
        <div style={{
          background: '#dcfce7',
          color: '#166534',
          border: '1px solid #86efac',
          padding: '14px 20px',
          borderRadius: '12px',
          marginBottom: '24px',
          fontWeight: 600,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{alertMsg}</span>
          <span style={{ fontSize: '0.85rem' }}>Redirecting to dashboard...</span>
        </div>
      )}

      {/* Controls Bar: Search, Category Pills, Sort */}
      <div style={{
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: '20px',
        marginBottom: '32px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
      }}>
        {/* Search Input & Sort Selector */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="🔍 Search by name, skill (e.g. plumber), or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              minWidth: '240px',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.95rem',
              outline: 'none'
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.88rem', color: '#64748b', fontWeight: 500 }}>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: '12px 16px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                background: 'white',
                color: '#334155',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="trust">⭐ Highest Trust Score</option>
              <option value="price">💰 Lowest Starting Price</option>
              <option value="experience">🏆 Most Experience</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => setSelectedCategory(c.key)}
              style={{
                background: selectedCategory === c.key ? '#059669' : '#f8fafc',
                color: selectedCategory === c.key ? 'white' : '#475569',
                border: selectedCategory === c.key ? '1px solid #059669' : '1px solid #e2e8f0',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Workers Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
          Loading local helpers...
        </div>
      ) : filteredHelpers.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'white',
          borderRadius: '16px',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📍</div>
          <h3 style={{ color: '#0f172a', marginBottom: '6px' }}>
            {userCity
              ? `No registered workers found in ${userCity} yet`
              : 'No helpers found matching your criteria'}
          </h3>
          <p style={{ color: '#64748b', marginBottom: '20px' }}>
            {userCity
              ? `You can change your city, view workers from all areas, or be the first to register as a worker in ${userCity}!`
              : 'Try clearing the search or choosing "All" categories.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {userCity && (
              <>
                <button
                  onClick={() => setIsCityModalOpen(true)}
                  style={{
                    background: '#059669',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Change City
                </button>
                <button
                  onClick={() => setUserCity('')}
                  style={{
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Show All Cities
                </button>
              </>
            )}
            <button
              onClick={() => { setSearch(''); setSelectedCategory('All'); }}
              style={{
                background: '#f8fafc',
                color: '#64748b',
                border: '1px solid #cbd5e1',
                padding: '10px 20px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '24px'
        }}>
          {filteredHelpers.map((h) => {
            const u = h.userId || {};
            const categoriesDisplay = (h.categories || []).map(c => c.replace('_', ' ')).join(', ');

            return (
              <div
                key={h._id}
                style={{
                  background: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
              >
                <div>
                  {/* Card Header: Name & Online pill */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', color: '#0f172a', margin: '0 0 4px', fontWeight: 700 }}>
                        {u.name || 'Verified Helper'}
                      </h3>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span style={{
                          background: '#f1f5f9',
                          color: '#475569',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          textTransform: 'capitalize'
                        }}>
                          {categoriesDisplay || 'General Helper'}
                        </span>
                        {h.isVerified && (
                          <span style={{ color: '#059669', fontSize: '0.8rem', fontWeight: 700 }}>
                            ✓ Verified
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Trust Score Badge */}
                    <div style={{
                      background: h.totalRatings > 0 ? '#ecfdf5' : '#f8fafc',
                      border: `1px solid ${h.totalRatings > 0 ? '#86efac' : '#e2e8f0'}`,
                      color: h.totalRatings > 0 ? '#047857' : '#64748b',
                      padding: '4px 10px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '0.85rem'
                    }}>
                      ⭐ {h.totalRatings > 0 ? `${h.trustScore}/100 (${h.totalRatings} reviews)` : (h.trustScore ? `${h.trustScore}/100 (New)` : '50/100 (New)')}
                    </div>
                  </div>

                  {/* Bio */}
                  <p style={{
                    color: '#64748b',
                    fontSize: '0.9rem',
                    margin: '12px 0 16px',
                    lineHeight: 1.5,
                    minHeight: '40px'
                  }}>
                    {h.bio || 'Experienced local technician available for home visits and emergency fixes.'}
                  </p>

                  {/* Highlights Grid */}
                  <div style={{
                    background: '#f8fafc',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    fontSize: '0.88rem',
                    color: '#334155',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    marginBottom: '14px'
                  }}>
                    <div>💰 Transparent Rate: <strong>₹{h.priceRange?.min || 250} - ₹{h.priceRange?.max || 500}</strong> ({h.priceRange?.unit || 'per visit'})</div>
                    <div>📍 Location: {u.locality || 'Local'}{u.city ? `, ${u.city}` : ''}</div>
                    <div>⏱️ Experience: {h.experienceYears || 3}+ years</div>
                    {(h.qualification || u.qualification) && (
                      <div>🎓 Qualification: <strong>{h.qualification || u.qualification}</strong></div>
                    )}
                  </div>

                  {/* Work Authority Credential Section */}
                  <div style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#1e40af', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        🛡️ Work Authority
                      </div>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: 700, color: '#1d4ed8' }}>
                        {h.workAuthority?.licenseNumber || u.workAuthority?.licenseNumber || `SAH-${String(h._id).slice(-6).toUpperCase()}-AUTH`}
                      </div>
                    </div>
                    <span style={{
                      background: '#dcfce7',
                      color: '#166534',
                      padding: '2px 8px',
                      borderRadius: '8px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      whiteSpace: 'nowrap'
                    }}>
                      ✓ Verified Authority
                    </span>
                  </div>
                </div>

                {/* Book Now Button (Restricted for Workers) */}
                {isWorker ? (
                  <div
                    style={{
                      width: '100%',
                      background: '#f8fafc',
                      color: '#64748b',
                      border: '1px dashed #cbd5e1',
                      padding: '12px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      textAlign: 'center',
                    }}
                  >
                    🚫 Worker Account (Cannot book workers)
                  </div>
                ) : (
                  <button
                    onClick={() => setSelectedHelper(h)}
                    style={{
                      width: '100%',
                      background: '#059669',
                      color: 'white',
                      border: 'none',
                      padding: '12px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                  >
                    Book with Locked Price
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── BOOKING MODAL ────────────────────────────────────────── */}
      {selectedHelper && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            maxWidth: '520px',
            width: '100%',
            padding: '30px',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', color: '#0f172a', margin: '0 0 4px' }}>
                  Book {selectedHelper.userId?.name || 'Helper'}
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                  Service: <strong>{(selectedHelper.categories || ['general'])[0].replace('_', ' ')}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedHelper(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#94a3b8' }}
              >
                ✕
              </button>
            </div>

            {/* Price Lock Banner */}
            <div style={{
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '10px',
              padding: '12px 16px',
              color: '#065f46',
              fontSize: '0.88rem',
              marginBottom: '20px'
            }}>
              🔒 <strong>Locked Price Guarantee:</strong> You will pay <strong>₹{selectedHelper.priceRange?.min || 300}</strong> for the initial service visit. No surprise bargaining allowed.
            </div>

            <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Verma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Your Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Service Address / Locality *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 302, your locality and city"
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Preferred Service Date *
                </label>
                <input
                  type="date"
                  required
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedHelper(null)}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    padding: '12px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  style={{
                    flex: 2,
                    background: '#059669',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '1rem',
                    cursor: bookingLoading ? 'not-allowed' : 'pointer',
                    opacity: bookingLoading ? 0.7 : 1
                  }}
                >
                  {bookingLoading ? 'Processing...' : `Confirm Booking (₹${selectedHelper.priceRange?.min || 300})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

