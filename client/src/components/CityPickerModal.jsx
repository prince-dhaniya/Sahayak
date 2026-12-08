import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import LocationSelector from './LocationSelector';

export default function CityPickerModal({ isOpen, onClose }) {
  const { userCity, userLocality, setUserCity, setUserLocality, POPULAR_CITIES } = useAuth();
  const [customCity, setCustomCity] = useState(userCity || '');
  const [localityInput, setLocalityInput] = useState(userLocality || '');
  const [detecting, setDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSelectCity = (city) => {
    setCustomCity(city);
    setUserCity(city);
    if (onClose) onClose();
  };

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (!customCity.trim()) {
      setErrorMsg('Please enter or select a city.');
      return;
    }
    setUserCity(customCity.trim());
    setUserLocality(localityInput.trim());
    if (onClose) onClose();
  };

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          let detected = 'Haryana';

          // 1. Try high-precision reverse geocoding via OpenStreetMap
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
              { headers: { 'Accept-Language': 'en' }, signal: AbortSignal.timeout(3500) }
            );
            if (res.ok) {
              const data = await res.json();
              const addr = data.address || {};
              const city = addr.city || addr.town || addr.municipality || addr.state_district;
              const state = addr.state || '';

              if (city && city.toLowerCase() === 'chandigarh') {
                detected = 'Chandigarh';
              } else if (state.toLowerCase().includes('haryana')) {
                detected = city || 'Haryana';
              } else if (state.toLowerCase().includes('uttar pradesh')) {
                detected = city || 'UP';
              } else if (city) {
                detected = city;
              }
            }
          } catch {
            // fallback to bounding box checks below if offline or API blocked
          }

          // 2. Coordinate fallback checks for Chandigarh, Haryana, UP, and major metro regions
          if (detected === 'Delhi') {
            if (latitude > 30.6 && latitude < 30.85 && longitude > 76.65 && longitude < 76.95) {
              detected = 'Chandigarh';
            } else if (latitude > 26 && latitude < 27.5 && longitude > 80 && longitude < 82) {
              detected = 'Lucknow';
            } else if (latitude > 26.2 && latitude < 26.6 && longitude > 80.1 && longitude < 80.5) {
              detected = 'Kanpur';
            } else if (latitude > 25.2 && latitude < 25.5 && longitude > 82.8 && longitude < 83.2) {
              detected = 'Varanasi';
            } else if (latitude > 28.35 && latitude < 28.55 && longitude > 76.95 && longitude < 77.15) {
              detected = 'Gurugram';
            } else if (latitude > 28.3 && latitude < 28.5 && longitude > 77.25 && longitude < 77.4) {
              detected = 'Faridabad';
            } else if (latitude > 27.6 && latitude < 30.6 && longitude > 74.4 && longitude < 77.6) {
              detected = 'Haryana';
            } else if (latitude > 23.8 && latitude < 30.4 && longitude > 77.0 && longitude < 84.7) {
              detected = 'UP';
            } else if (latitude > 18.8 && latitude < 19.3 && longitude > 72.7 && longitude < 73.1) {
              detected = 'Mumbai';
            } else if (latitude > 12.8 && latitude < 13.2 && longitude > 77.4 && longitude < 77.8) {
              detected = 'Bengaluru';
            } else if (latitude > 18.4 && latitude < 18.7 && longitude > 73.7 && longitude < 74.0) {
              detected = 'Pune';
            } else if (latitude > 17.2 && latitude < 17.6 && longitude > 78.2 && longitude < 78.6) {
              detected = 'Hyderabad';
            } else if (latitude > 26.7 && latitude < 27.1 && longitude > 75.6 && longitude < 76.0) {
              detected = 'Jaipur';
            } else if (latitude > 22.3 && latitude < 22.8 && longitude > 88.2 && longitude < 88.6) {
              detected = 'Kolkata';
            }
          }
          setUserCity(detected);
          setDetecting(false);
          if (onClose) onClose();
        } catch (err) {
          setDetecting(false);
          setErrorMsg('Could not determine exact city from GPS. Please select below.');
        }
      },
      (err) => {
        setDetecting(false);
        setErrorMsg('Location access was denied or timed out. Please choose your city manually.');
      },
      { timeout: 7000 }
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '540px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          animation: 'fadeIn 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'linear-gradient(to right, #f8fafc, #ffffff)',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>
              Choose Your City
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              Only verified workers available in your location will be displayed.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b',
              fontSize: '1.1rem',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '20px 24px' }}>
          {errorMsg && (
            <div
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                fontSize: '0.85rem',
                color: '#b91c1c',
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* GPS Auto-Detect Button */}
          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={detecting}
            style={{
              width: '100%',
              padding: '10px 16px',
              marginBottom: '18px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '10px',
              color: '#047857',
              fontWeight: 700,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: detecting ? 'wait' : 'pointer',
            }}
          >
            {detecting ? '📡 Detecting your location...' : '🎯 Detect My City Automatically (GPS)'}
          </button>

          {/* Popular Cities Chips */}
          <div style={{ marginBottom: '18px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '10px',
              }}
            >
              Popular Cities
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {POPULAR_CITIES.map((city) => {
                const isSelected = userCity && userCity.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: isSelected ? '2px solid #059669' : '1px solid #e2e8f0',
                      background: isSelected ? '#ecfdf5' : '#f8fafc',
                      color: isSelected ? '#065f46' : '#334155',
                      fontWeight: isSelected ? 800 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {isSelected && '✓ '}
                    {city}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom City & Locality Autocomplete Form */}
          <form onSubmit={handleApplyCustom} style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
            <div style={{ marginBottom: '14px' }}>
              <LocationSelector
                city={customCity}
                place={localityInput}
                onCityChange={(c) => setCustomCity(c)}
                onPlaceChange={(p) => setLocalityInput(p)}
                cityLabel="City Autocomplete"
                placeLabel="Place / Locality (Within City)"
                cityPlaceholder="Enter City name"
                placePlaceholder="Enter Place name"

                layout="grid"
              />
            </div>

            <div>
              <button
                type="submit"
                style={{
                  padding: '8px 18px',
                  background: '#059669',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Set Location
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

