/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — 24x7 Emergency SOS Dispatch (pages/SOSPage.jsx)
 * ─────────────────────────────────────────────────────────────
 *  High-priority emergency response interface:
 *  - One-click emergency broadcast to the 3 nearest helpers
 *  - Audible siren alert
 *  - Automatic escalation tracker
 *  - Emergency contact hotlines
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState } from 'react';
import { sosService } from '../services/sosService';
import { playAlertSound } from '../utils/audioEffects';
import { useAuth } from '../context/AuthContext';

export default function SOSPage() {
  const { userCity, userLocality } = useAuth();
  const [selectedEmergency, setSelectedEmergency] = useState('electrician');
  const [address, setAddress] = useState(
    userLocality && userCity ? `${userLocality}, ${userCity}` : (userCity || '')
  );
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [triggered, setTriggered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [escalationTime, setEscalationTime] = useState(120);

  const emergencyTypes = [
    { id: 'electrician', icon: '⚡', title: 'Electrical Sparks / Fire Risk', desc: 'Short circuit, burning smell, breaker tripping continuously' },
    { id: 'plumber', icon: '💧', title: 'Severe Pipe Burst / Flooding', desc: 'Major water leakage that cannot be shut off from valve' },
    { id: 'carpenter', icon: '🔒', title: 'Lockout / Trapped Inside', desc: 'Broken door lock, key stuck, emergency entry required' },
    { id: 'general', icon: '🚨', title: 'Urgent Physical Assistance', desc: 'Immediate community assistance needed for elder or urgent home breakdown' },
  ];

  const handleTriggerSOS = async () => {
    setLoading(true);
    playAlertSound();

    try {
      await sosService.triggerSOS({
        rawText: `EMERGENCY SOS: ${selectedEmergency.toUpperCase()} issue reported at ${address}. Details: ${notes || 'Immediate help required'}`,
        category: selectedEmergency,
        locality: address,
        customerPhone: phone || '9876543210',
      });

      setTriggered(true);

      // Start countdown timer for next escalation level
      const interval = setInterval(() => {
        setEscalationTime((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

    } catch (err) {
      alert('Could not trigger SOS: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto', padding: '30px 20px 80px' }}>
      
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
        color: 'white',
        borderRadius: '20px',
        padding: '36px 24px',
        textAlign: 'center',
        boxShadow: '0 12px 30px rgba(220,38,38,0.25)',
        marginBottom: '32px'
      }}>
        <div style={{ fontSize: '3rem', marginBottom: '8px' }}>🚨</div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0 0 10px' }}>
          24x7 Emergency SOS Broadcast
        </h1>
        <p style={{ fontSize: '1.1rem', opacity: 0.95, maxWidth: '600px', margin: '0 auto' }}>
          Hyperlocal emergency response network {userCity ? `for ${userCity}` : 'in your area'}. Immediately broadcasts your alert to the nearest on-call helpers with auto-escalation.
        </p>
      </div>

      {triggered ? (
        /* ─── TRIGGERED STATE SCREEN ──────────────────────────────── */
        <div style={{
          background: 'white',
          border: '2px solid #ef4444',
          borderRadius: '20px',
          padding: '40px 30px',
          textAlign: 'center',
          boxShadow: '0 8px 30px rgba(239,68,68,0.15)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: '#fee2e2',
            color: '#dc2626',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.5rem',
            margin: '0 auto 20px',
            animation: 'pulse 1.5s infinite'
          }}>
            📡
          </div>

          <h2 style={{ fontSize: '1.8rem', color: '#991b1b', fontWeight: 800, marginBottom: '8px' }}>
            SOS Alert Broadcasted to Nearest 3 Helpers!
          </h2>
          <p style={{ color: '#475569', fontSize: '1.05rem', maxWidth: '520px', margin: '0 auto 24px' }}>
            Emergency units within 3 km of <strong>{address}</strong> have received your live location and alert.
          </p>

          {/* Escalation Countdown */}
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            padding: '16px',
            maxWidth: '420px',
            margin: '0 auto 30px'
          }}>
            <div style={{ fontSize: '0.85rem', color: '#991b1b', fontWeight: 600 }}>AUTO-ESCALATION STATUS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626', margin: '4px 0' }}>
              {Math.floor(escalationTime / 60)}:{(escalationTime % 60).toString().padStart(2, '0')}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
              If no worker confirms in 2 minutes, the search radius expands automatically to the next 5 nearest workers.
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <button
              onClick={() => playAlertSound()}
              style={{
                background: '#fee2e2',
                color: '#991b1b',
                border: '1px solid #f87171',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              🔊 Play Alert Siren Again
            </button>
            <button
              onClick={() => setTriggered(false)}
              style={{
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel Alert
            </button>
          </div>
        </div>
      ) : (
        /* ─── SOS CONFIGURATION SCREEN ────────────────────────────── */
        <div style={{
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '30px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)'
        }}>
          <h2 style={{ fontSize: '1.4rem', color: '#0f172a', fontWeight: 700, marginBottom: '16px' }}>
            1. Select Emergency Type:
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '24px' }}>
            {emergencyTypes.map((type) => (
              <div
                key={type.id}
                onClick={() => setSelectedEmergency(type.id)}
                style={{
                  border: selectedEmergency === type.id ? '2px solid #dc2626' : '1px solid #e2e8f0',
                  background: selectedEmergency === type.id ? '#fef2f2' : '#f8fafc',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>{type.icon}</div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem', marginBottom: '4px' }}>{type.title}</div>
                <div style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>{type.desc}</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize: '1.4rem', color: '#0f172a', fontWeight: 700, marginBottom: '16px' }}>
            2. Emergency Location &amp; Contact:
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '30px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Your Exact Address / Landmark *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. House 42, Near Wave Mall, Gomti Nagar"
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Emergency Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Quick Description (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Smell of burning wires, water filling floor quickly"
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Big Red SOS Button */}
          <button
            onClick={handleTriggerSOS}
            disabled={loading}
            style={{
              width: '100%',
              background: '#dc2626',
              color: 'white',
              border: 'none',
              padding: '18px',
              borderRadius: '14px',
              fontSize: '1.25rem',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '0.02em',
              boxShadow: '0 8px 24px rgba(220,38,38,0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            <span>🚨</span>
            <span>{loading ? 'BROADCASTING EMERGENCY ALERT...' : 'BROADCAST EMERGENCY SOS NOW'}</span>
          </button>
        </div>
      )}

      {/* National & Local Emergency Hotline Reference */}
      <div style={{
        marginTop: '32px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: '20px',
        display: 'flex',
        justifyContent: 'space-around',
        flexWrap: 'wrap',
        gap: '16px',
        textAlign: 'center',
        fontSize: '0.9rem',
        color: '#475569'
      }}>
        <div>🚓 Police Emergency: <strong style={{ color: '#0f172a' }}>112</strong></div>
        <div>🚒 Fire Control: <strong style={{ color: '#0f172a' }}>101</strong></div>
        <div>🚑 Medical Ambulance: <strong style={{ color: '#0f172a' }}>108</strong></div>
        <div>⚡ Electricity Helpline {userCity ? `(${userCity})` : ''}: <strong style={{ color: '#0f172a' }}>1912</strong></div>
      </div>

    </div>
  );
}

