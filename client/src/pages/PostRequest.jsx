/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — AI-Powered Help Request (pages/PostRequest.jsx)
 * ─────────────────────────────────────────────────────────────
 *  Features:
 *  - Free-text problem description in Hindi or English
 *  - Instant real-time AI classification preview (Category & Urgency 1-5)
 *  - Automated matching engine with composite ranking algorithm
 *  - Immediate one-click booking on matched candidates
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { requestService } from '../services/requestService';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import LocationSelector from '../components/LocationSelector';

export default function PostRequest() {
  const { user, userCity, userLocality } = useAuth();
  const isWorker = user?.role === 'worker';
  const [rawText, setRawText] = useState('');
  const [requestCity, setRequestCity] = useState(userCity || 'Lucknow');
  const [locality, setLocality] = useState(userLocality || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isSOS, setIsSOS] = useState(false);

  // AI Classification state
  const [aiPreview, setAiPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Matching results state
  const [matches, setMatches] = useState([]);
  const [createdRequest, setCreatedRequest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingWorkerId, setBookingWorkerId] = useState(null);

  const navigate = useNavigate();

  // Quick prompt templates
  const templates = [
    { label: '⚡ Sparking wire in kitchen', text: 'Main switch box se sparks nikal rahe hain aur smell aa rahi hai. Urgent electrician chahiye.' },
    { label: '💧 Bathroom tap leaking', text: 'Bathroom ka tap burst ho gaya hai aur continuously paani leak ho raha hai.' },
    { label: '❄️ AC not cooling', text: 'Split AC chalu hai par cooling bilkul nahi ho rahi, sirf fan chal raha hai.' },
    { label: '🪚 Door lock broken', text: 'Main bedroom door ka lock jammed ho gaya hai, handle ghum nahi raha.' },
  ];

  // Analyze text with AI
  const handleAnalyzeText = async (textToAnalyze) => {
    const text = textToAnalyze || rawText;
    if (!text.trim()) return;

    setAnalyzing(true);
    try {
      const res = await api.post('/ai/categorize', { text });
      if (res.data?.classification) {
        setAiPreview(res.data.classification);
      }
    } catch (err) {
      console.warn('AI analysis error:', err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Submit Request & Trigger Matching Engine
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isWorker) {
      alert('Worker accounts cannot post requests. Only Requesters can request help.');
      return;
    }
    if (!rawText.trim()) return;

    setSubmitting(true);
    try {
      // 1. Create the Help Request
      const reqRes = await requestService.createRequest({
        rawText,
        locality: locality || userLocality || 'Local',
        city: requestCity || userCity || 'Lucknow',
        customerName: customerName || 'Citizen',
        customerPhone: customerPhone || '9876543210',
        isSOS,
      });

      const reqData = reqRes?.request || reqRes?.data?.request || reqRes;
      setCreatedRequest(reqData);

      // 2. Trigger the Matching Engine
      const matchRes = await api.post('/match', { requestId: reqData._id });
      const matchedWorkers = matchRes.data?.matches || [];
      setMatches(matchedWorkers);

    } catch (err) {
      alert('Error creating request: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  // Book a matched worker
  const handleBookMatchedWorker = async (worker) => {
    if (isWorker) {
      alert('Worker accounts cannot book workers.');
      return;
    }
    const helperId = worker.helperId || worker._id;
    setBookingWorkerId(helperId);

    try {
      await bookingService.createBooking({
        requestId: createdRequest?._id,
        helperId,
        agreedPrice: worker.helper?.priceRange?.min || 350,
        customerName,
        customerPhone,
        address: locality ? `${locality}, ${requestCity || ''}` : (requestCity || 'Local'),
        type: 'instant',
      });

      alert(`🎉 Successfully booked ${worker.helper?.userId?.name || 'Helper'}!`);
      navigate('/dashboard');
    } catch (err) {
      alert('Booking failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setBookingWorkerId(null);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px 20px 80px' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2.4rem', color: '#0f172a', fontWeight: 800, marginBottom: '8px' }}>
          📝 Post a Help Request
        </h1>
        <p style={{ color: '#64748b', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
          Describe your problem in plain words. Our AI model automatically identifies the service category and finds the nearest qualified helpers.
        </p>
      </div>

      {isWorker && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          padding: '14px 18px',
          borderRadius: '12px',
          marginBottom: '24px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>🚫</span>
          <span>Worker accounts cannot post requests or book workers. Please login as a Candidate/Requester to hire helpers.</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: matches.length > 0 ? '1fr' : '1fr', gap: '30px' }}>
        
        {/* Request Input Form */}
        <div style={{
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '30px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)'
        }}>
          <form onSubmit={handleSubmit}>
            
            {/* Quick Templates */}
            <div style={{ marginBottom: '16px' }}>
              <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                💡 Quick Example Templates:
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {templates.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRawText(tmpl.text);
                      handleAnalyzeText(tmpl.text);
                    }}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '16px',
                      padding: '6px 12px',
                      fontSize: '0.82rem',
                      color: '#334155',
                      cursor: 'pointer'
                    }}
                  >
                    {tmpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Problem Description Area */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                Describe your issue in detail:
              </label>
              <textarea
                rows={4}
                required
                placeholder="e.g. Hamare kitchen me main switch board se sparks nikal rahe hain aur light chali gayi hai..."
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (e.target.value.length > 15) {
                    handleAnalyzeText(e.target.value);
                  }
                }}
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '1rem',
                  lineHeight: 1.5,
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            {/* AI Real-time Classification Preview Card */}
            {aiPreview && (
              <div style={{
                background: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: '12px',
                padding: '16px 20px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.8rem' }}>🤖</span>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>
                      AI Detection Result
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#14532d', textTransform: 'capitalize' }}>
                      {aiPreview.category?.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 600 }}>Detected Urgency</div>
                    <div style={{
                      fontWeight: 800,
                      fontSize: '1rem',
                      color: aiPreview.urgency >= 4 ? '#dc2626' : '#d97706'
                    }}>
                      Level {aiPreview.urgency} / 5 {aiPreview.urgency >= 4 ? '🔥 Critical' : '⚡ Normal'}
                    </div>
                  </div>

                  <div style={{
                    background: '#dcfce7',
                    color: '#166534',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 700
                  }}>
                    {Math.round((aiPreview.confidence || 0.9) * 100)}% Confidence
                  </div>
                </div>
              </div>
            )}

            {/* Contact Details */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Your Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sandeep Gupta"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* Location Selector (City & Place Autocomplete) */}
            <div style={{ marginBottom: '20px' }}>
              <LocationSelector
                city={requestCity}
                place={locality}
                onCityChange={(c) => setRequestCity(c)}
                onPlaceChange={(p) => setLocality(p)}
                cityLabel="City *"
                placeLabel="Area / Locality / Landmark *"
                cityPlaceholder="Apna city likhein..."
                placePlaceholder="Jagah ka naam likhein (e.g. Gomti Nagar, Aliganj)..."
                layout="grid"
              />
            </div>

            {/* Emergency Checkbox */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: isSOS ? '#fee2e2' : '#f8fafc',
              border: isSOS ? '1px solid #f87171' : '1px solid #e2e8f0',
              padding: '12px 16px',
              borderRadius: '10px',
              marginBottom: '24px',
              cursor: 'pointer'
            }} onClick={() => setIsSOS(!isSOS)}>
              <input
                type="checkbox"
                checked={isSOS}
                onChange={(e) => setIsSOS(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#dc2626' }}
              />
              <div>
                <span style={{ fontWeight: 700, color: isSOS ? '#991b1b' : '#1e293b', fontSize: '0.95rem' }}>
                  🚨 Flag as Emergency SOS (Highest Priority)
                </span>
                <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>
                  Sets urgency to Level 5 and expands search radius to immediate available workers.
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              style={{
                width: '100%',
                background: isSOS ? '#dc2626' : '#059669',
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '1.05rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
                boxShadow: isSOS ? '0 4px 14px rgba(220,38,38,0.3)' : '0 4px 14px rgba(5,150,105,0.2)'
              }}
            >
              {submitting ? 'Matching Nearest Helpers...' : '🔍 Find & Rank Best Matching Helpers'}
            </button>
          </form>
        </div>

        {/* ─── MATCHED CANDIDATES SECTION ───────────────────────────── */}
        {matches.length > 0 && (
          <div style={{ marginTop: '40px' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.8rem', color: '#0f172a', fontWeight: 800 }}>
                🎯 Top Matched Helpers for Your Request
              </h2>
              <p style={{ color: '#64748b' }}>
                Ranked using Sahayak's Hyperlocal Matching Algorithm (Distance + Urgency + Trust Score).
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {matches.map((match, idx) => {
                const helper = match.helper || {};
                const userObj = helper.userId || {};
                const score = match.matchScore || match.score || helper.trustScore || 50;
                const distance = match.distance || 1.2;

                return (
                  <div
                    key={idx}
                    style={{
                      background: 'white',
                      border: idx === 0 ? '2px solid #059669' : '1px solid #e2e8f0',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: idx === 0 ? '0 8px 24px rgba(5,150,105,0.1)' : '0 2px 8px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      {idx === 0 && (
                        <span style={{
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          display: 'inline-block',
                          marginBottom: '8px'
                        }}>
                          🏆 #1 BEST MATCH
                        </span>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 style={{ fontSize: '1.2rem', color: '#0f172a', margin: '0 0 4px', fontWeight: 700 }}>
                            {userObj.name || 'Local Helper'}
                          </h3>
                          <span style={{
                            background: '#f1f5f9',
                            color: '#475569',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            textTransform: 'capitalize'
                          }}>
                            {(helper.categories || ['general'])[0].replace('_', ' ')}
                          </span>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#059669' }}>
                            {score} pts
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Match Score</span>
                        </div>
                      </div>

                      <div style={{
                        background: '#f8fafc',
                        borderRadius: '10px',
                        padding: '12px',
                        margin: '16px 0',
                        fontSize: '0.88rem',
                        color: '#334155',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}>
                        <div>📍 Distance: <strong>{distance} km away</strong></div>
                        <div>⭐ Trust Score: <strong>{helper.trustScore || 88}/100</strong></div>
                        <div>💰 Upfront Rate: <strong>₹{helper.priceRange?.min || 300}</strong> ({helper.priceRange?.unit || 'visit'})</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleBookMatchedWorker(match)}
                      disabled={bookingWorkerId === (match.helperId || match._id)}
                      style={{
                        width: '100%',
                        background: '#059669',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        cursor: 'pointer'
                      }}
                    >
                      {bookingWorkerId === (match.helperId || match._id) ? 'Booking...' : 'Book This Helper Now'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}

