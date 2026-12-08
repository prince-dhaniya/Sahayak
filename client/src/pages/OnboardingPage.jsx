/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Onboarding Page (pages/OnboardingPage.jsx)
 * ─────────────────────────────────────────────────────────────
 *  Step 1: Choose role — "I am a Candidate" vs "I am a Worker/Employer"
 *  Step 2: Fill role-specific profile form
 *  Step 3: Data saved → Redirect to Dashboard
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LocationSelector from '../components/LocationSelector';

const SERVICE_CATEGORIES = [
  'electrician',
  'plumber',
  'carpenter',
  'ac_technician',
  'cleaner',
  'painter',
  'mechanic',
  'locksmith',
  'pest_control',
  'appliance_repair',
  'general',
];

const POPULAR_CITIES = [
  'Haryana', 'UP', 'Chandigarh', 'Delhi', 'Noida', 'Gurugram',
  'Lucknow', 'Kanpur', 'Varanasi', 'Mumbai', 'Bengaluru', 'Pune',
  'Hyderabad', 'Jaipur', 'Kolkata', 'Ahmedabad', 'Patna', 'Bhopal', 'Indore'
];

export default function OnboardingPage() {
  const [step, setStep] = useState(1); // 1 = role pick, 2 = profile form
  const [selectedRole, setSelectedRole] = useState('');

  // Common fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Haryana');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');

  // Requester-specific
  const [emergencyContact, setEmergencyContact] = useState('');
  const [helpPreferences, setHelpPreferences] = useState([]);

  // Worker-specific
  const [occupation, setOccupation] = useState('electrician');
  const [experienceYears, setExperienceYears] = useState('2');
  const [hourlyRate, setHourlyRate] = useState('300');
  const [qualification, setQualification] = useState('');
  const [bio, setBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isEditMode = new URLSearchParams(location.search).get('edit') === 'true';

  // Redirect if onboarding already done (unless editing profile), and pre-fill fields
  useEffect(() => {
    if (!user) return;

    if (!isEditMode && user.onboardingCompleted) {
      navigate('/dashboard');
      return;
    }

    // Pre-fill existing user details
    if (user.name) setName(user.name);
    if (user.phone) setPhone(user.phone);
    if (user.city) setCity(user.city);
    if (user.locality) setLocality(user.locality);
    if (user.address) setAddress(user.address);
    if (user.qualification) setQualification(user.qualification);
    if (user.emergencyContact) setEmergencyContact(user.emergencyContact);
    if (Array.isArray(user.helpPreferences)) setHelpPreferences(user.helpPreferences);

    if (isEditMode && user.role) {
      setSelectedRole(user.role === 'admin' ? 'requester' : user.role);
      setStep(2);

      if (user.role === 'worker') {
        api.get('/auth/me')
          .then((res) => {
            const hp = res.data?.helperProfile;
            if (hp) {
              if (hp.categories?.[0]) setOccupation(hp.categories[0]);
              if (hp.experienceYears !== undefined) setExperienceYears(String(hp.experienceYears));
              if (hp.priceRange?.min !== undefined) setHourlyRate(String(hp.priceRange.min));
              if (hp.qualification) setQualification(hp.qualification);
              if (hp.bio) setBio(hp.bio);
            }
          })
          .catch(() => {});
      }
    }
  }, [user, isEditMode, navigate]);

  // If not logged in, go to login
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep(2);
    setErrorMsg('');
  };

  const handlePreferenceToggle = (pref) => {
    setHelpPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        role: selectedRole,
        name: name.trim(),
        phone: phone.trim(),
        city,
        locality: locality.trim(),
        address: address.trim(),
      };

      if (selectedRole === 'requester') {
        payload.emergencyContact = emergencyContact.trim();
        payload.helpPreferences = helpPreferences;
      }

      if (selectedRole === 'worker') {
        payload.occupation = occupation;
        payload.categories = [occupation];
        payload.experienceYears = Number(experienceYears) || 0;
        payload.qualification = qualification.trim();
        payload.priceRange = {
          min: Number(hourlyRate) || 250,
          max: (Number(hourlyRate) || 250) * 1.5,
          unit: 'per visit',
        };
        payload.bio = bio.trim();
      }

      await completeOnboarding(payload);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  // ─── Shared Styles ────────────────────────────────────────
  const inputStyle = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155',
    marginBottom: '5px',
  };

  // ─── STEP 1: Role Selection ───────────────────────────────
  if (step === 1) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <div style={{ width: '100%', maxWidth: '520px' }}>

          {/* Greeting */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>👋</div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>
              Welcome to Sahayak!
            </h1>
            <p style={{ color: '#64748b', fontSize: '1rem', margin: 0 }}>
              Tell us who you are so we can personalize your experience.
            </p>
          </div>

          {/* Role Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Candidate / Requester */}
            <button
              onClick={() => handleRoleSelect('requester')}
              style={{
                background: 'white',
                border: '2px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px 24px',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                transition: 'all 0.2s',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#059669'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(5,150,105,0.12)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
            >
              <div style={{
                width: '64px', height: '64px', borderRadius: '16px',
                background: '#ecfdf5', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '2rem', flexShrink: 0,
              }}>
                👤
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>
                  I am a Candidate
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
                  I need help — find electricians, plumbers, carpenters and more near me.
                </p>
              </div>
              <span style={{ fontSize: '1.5rem', color: '#94a3b8', marginLeft: 'auto' }}>→</span>
            </button>

            {/* Worker / Employer */}
            <button
              onClick={() => handleRoleSelect('worker')}
              style={{
                background: 'white',
                border: '2px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px 24px',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                transition: 'all 0.2s',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(37,99,235,0.12)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
            >
              <div style={{
                width: '64px', height: '64px', borderRadius: '16px',
                background: '#eef2ff', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '2rem', flexShrink: 0,
              }}>
                🛠️
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>
                  I am a Worker / Employer
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
                  I offer my skills — get booked by customers, build trust score, earn money.
                </p>
              </div>
              <span style={{ fontSize: '1.5rem', color: '#94a3b8', marginLeft: 'auto' }}>→</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── STEP 2: Profile Form ─────────────────────────────────
  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 20px 80px' }}>
      <div style={{ width: '100%', maxWidth: '560px' }}>

        {/* Back + Header */}
        <div style={{ marginBottom: '24px' }}>
          <button
            onClick={() => {
              if (isEditMode) {
                navigate('/dashboard');
              } else {
                setStep(1);
                setErrorMsg('');
              }
            }}
            style={{
              background: 'none', border: 'none', color: '#059669',
              fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer',
              padding: 0, marginBottom: '12px', display: 'flex',
              alignItems: 'center', gap: '4px',
            }}
          >
            {isEditMode ? '← Back to Dashboard' : '← Back to role selection'}
          </button>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
            {isEditMode
              ? '✏️ Edit Your Profile'
              : (selectedRole === 'requester' ? '👤 Complete Your Profile' : '🛠️ Set Up Your Worker Profile')}
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.92rem', margin: 0 }}>
            {selectedRole === 'requester'
              ? 'Tell us about yourself so helpers can serve you better.'
              : 'Share your expertise so customers can find and book you.'}
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '28px',
          boxShadow: '0 6px 20px rgba(0,0,0,0.04)',
        }}>

          {errorMsg && (
            <div style={{
              background: '#fef2f2', color: '#991b1b',
              border: '1px solid #fca5a5', padding: '10px 14px',
              borderRadius: '8px', fontSize: '0.88rem', marginBottom: '16px',
            }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

            {/* ─── COMMON FIELDS ─── */}
            <div>
              <label style={labelStyle}>Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Phone Number</label>
              <input
                type="tel"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={inputStyle}
              />
            </div>

            <LocationSelector
              city={city}
              place={locality}
              onCityChange={(val) => setCity(val)}
              onPlaceChange={(val) => setLocality(val)}
              labelStyle={labelStyle}
              inputStyle={inputStyle}
              layout="grid"
            />

            <div>
              <label style={labelStyle}>Full Address</label>
              <input
                type="text"
                placeholder="e.g. Flat 204, Green Tower, Gomti Nagar, Lucknow"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={inputStyle}
              />
            </div>

            {/* ─── REQUESTER-SPECIFIC ─── */}
            {selectedRole === 'requester' && (
              <>
                <div>
                  <label style={labelStyle}>Emergency Contact Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. Family member's phone number"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>What kind of help do you usually need?</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                    {['Electrical', 'Plumbing', 'Carpentry', 'AC Repair', 'Cleaning', 'Painting', 'Locksmith', 'General'].map((pref) => (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => handlePreferenceToggle(pref.toLowerCase())}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          border: helpPreferences.includes(pref.toLowerCase()) ? '2px solid #059669' : '1px solid #cbd5e1',
                          background: helpPreferences.includes(pref.toLowerCase()) ? '#ecfdf5' : '#f8fafc',
                          color: helpPreferences.includes(pref.toLowerCase()) ? '#047857' : '#475569',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                          transition: 'all 0.12s',
                        }}
                      >
                        {helpPreferences.includes(pref.toLowerCase()) ? '✓ ' : ''}{pref}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ─── WORKER-SPECIFIC ─── */}
            {selectedRole === 'worker' && (
              <>
                <div>
                  <label style={labelStyle}>Occupation / Skill Category *</label>
                  <select
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>Years of Experience</label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      placeholder="e.g. 5"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Rate per Visit (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 300"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={labelStyle}>Qualification / Education</label>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic' }}>Optional (not required for everyone)</span>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. ITI Certified, Diploma in Electrical, 10th / 12th Pass, Graduate"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    style={inputStyle}
                  />
                  <span style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '3px', display: 'block' }}>
                    Add your diploma, technical certification, or education if you have one.
                  </span>
                </div>

                <div>
                  <label style={labelStyle}>Short Bio / Description</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Experienced electrician specializing in house wiring, switchboard repairs, and inverter installations. Available 7 days a week."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>

                {/* Work Authority Preview */}
                <div style={{
                  background: '#eef2ff',
                  border: '1px solid #c7d2fe',
                  borderRadius: '12px',
                  padding: '14px 16px',
                }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#3730a3', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    🏛️ Work Authority Certificate
                  </div>
                  <p style={{ fontSize: '0.86rem', color: '#4338ca', margin: 0, lineHeight: 1.5 }}>
                    Upon completing registration, Sahayak will automatically generate your <strong>Trade License ID</strong> and verify your profile. Your Work Authority credentials will appear on your Dashboard and be visible to customers.
                  </p>
                  {qualification.trim() && (
                    <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#1e40af', fontWeight: 600 }}>
                      🎓 Qualification Credential: <span style={{ background: '#dbeafe', padding: '2px 8px', borderRadius: '6px' }}>{qualification.trim()}</span>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                background: loading ? '#94a3b8' : (selectedRole === 'worker' ? '#2563eb' : '#059669'),
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                marginTop: '6px',
              }}
            >
              {loading ? 'Saving...' : (isEditMode ? 'Save Profile Changes →' : 'Complete Profile & Continue →')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

