/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — LocationSelector Component
 *  (src/components/LocationSelector.jsx)
 * ─────────────────────────────────────────────────────────────
 *  Clean, lightweight, and responsive dependent location selector:
 *    - Field 1 (City): Autocomplete with debounce & keyboard navigation
 *    - Field 2 (Place): Enabled upon city selection, loads & filters localities
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef } from 'react';
import { searchCities, searchPlaces } from '../services/locationService';

// ─── Simple Reusable Autocomplete Input ────────────────────────
function AutocompleteField({
  label,
  value,
  placeholder,
  disabled,
  icon,
  loading,
  suggestions,
  showDropdown,
  highlightIndex,
  dropdownRef,
  emptyMessage,
  onChange,
  onSelect,
  onClear,
  onKeyDown,
  onFocus,
  setHighlightIndex,
}) {
  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
        {label}
      </label>

      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={value}
          disabled={disabled}
          placeholder={disabled ? 'Pehle City chunein...' : placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          autoComplete="off"
          style={{
            width: '100%',
            padding: '11px 36px 11px 14px',
            border: `1.5px solid ${showDropdown ? '#059669' : '#cbd5e1'}`,
            borderRadius: '10px',
            fontSize: '0.94rem',
            color: disabled ? '#94a3b8' : '#0f172a',
            background: disabled ? '#f8fafc' : '#ffffff',
            cursor: disabled ? 'not-allowed' : 'text',
            outline: 'none',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            boxShadow: showDropdown ? '0 0 0 3px rgba(5, 150, 105, 0.12)' : 'none',
          }}
        />

        {/* Action / Status Icons */}
        <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center' }}>
          {loading ? (
            <div style={{ width: '16px', height: '16px', border: '2px solid #e2e8f0', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
          ) : value && !disabled ? (
            <button
              type="button"
              onClick={onClear}
              style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', color: '#64748b', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              ✕
            </button>
          ) : (
            <span style={{ fontSize: '0.9rem', opacity: 0.6 }}>{icon}</span>
          )}
        </div>
      </div>

      {/* Dropdown Suggestions (Max 10 with scroll) */}
      {showDropdown && !disabled && (
        <div
          ref={dropdownRef}
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            maxHeight: '220px',
            overflowY: 'auto',
            zIndex: 1050,
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
            marginTop: '4px',
          }}
        >
          {suggestions.length > 0 ? (
            suggestions.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                onMouseDown={(e) => { e.preventDefault(); onSelect(item); }}
                onMouseEnter={() => setHighlightIndex(idx)}
                style={{
                  padding: '10px 14px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: idx === highlightIndex ? '#059669' : '#1e293b',
                  background: idx === highlightIndex ? '#ecfdf5' : '#ffffff',
                  borderBottom: '1px solid #f8fafc',
                }}
              >
                <span>{icon}</span>
                <span style={{ fontWeight: idx === highlightIndex ? 600 : 400 }}>{item}</span>
              </div>
            ))
          ) : value.trim() ? (
            <div style={{ padding: '12px', textAlign: 'center', color: '#94a3b8', fontSize: '0.88rem', fontStyle: 'italic' }}>
              {emptyMessage}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

// ─── Main LocationSelector ─────────────────────────────────────
export default function LocationSelector({
  city = '',
  place = '',
  onCityChange,
  onPlaceChange,
  cityLabel = 'City *',
  placeLabel = 'Locality / Area',
  cityPlaceholder = 'Apna city likhein...',
  placePlaceholder = 'Jagah ka naam likhein...',
  layout = 'grid',
}) {
  // City state
  const [cityInput, setCityInput] = useState(city);
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [cityLoading, setCityLoading] = useState(false);
  const [cityHighlight, setCityHighlight] = useState(-1);

  // Place state
  const [placeInput, setPlaceInput] = useState(place);
  const [placeSuggestions, setPlaceSuggestions] = useState([]);
  const [showPlaceDropdown, setShowPlaceDropdown] = useState(false);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [placeHighlight, setPlaceHighlight] = useState(-1);

  const cityDropdownRef = useRef(null);
  const placeDropdownRef = useRef(null);

  // Synchronize with external props
  useEffect(() => { setCityInput(city); }, [city]);
  useEffect(() => { setPlaceInput(place); }, [place]);

  // City search with 300ms debounce
  useEffect(() => {
    if (!cityInput || cityInput === city) {
      setCitySuggestions([]);
      return;
    }
    setCityLoading(true);
    const timer = setTimeout(async () => {
      const results = await searchCities(cityInput);
      setCitySuggestions(results);
      setCityLoading(false);
      setCityHighlight(-1);
    }, 300);
    return () => clearTimeout(timer);
  }, [cityInput, city]);

  // Place search with 300ms debounce
  useEffect(() => {
    if (!city) {
      setPlaceSuggestions([]);
      return;
    }
    setPlaceLoading(true);
    const timer = setTimeout(async () => {
      const results = await searchPlaces(city, placeInput);
      setPlaceSuggestions(results);
      setPlaceLoading(false);
      setPlaceHighlight(-1);
    }, 300);
    return () => clearTimeout(timer);
  }, [placeInput, city]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) setShowCityDropdown(false);
      if (placeDropdownRef.current && !placeDropdownRef.current.contains(e.target)) setShowPlaceDropdown(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Keyboard navigation helper
  const handleKeyNav = (e, suggestions, highlight, setHighlight, onSelect, setShow) => {
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(Math.min(highlight + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(Math.max(highlight - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlight >= 0 && suggestions[highlight]) onSelect(suggestions[highlight]);
    } else if (e.key === 'Escape') {
      setShow(false);
    }
  };

  // City Handlers
  const handleCitySelect = (selectedCity) => {
    setCityInput(selectedCity);
    setShowCityDropdown(false);
    if (onCityChange) onCityChange(selectedCity);
    // Reset place whenever city changes
    setPlaceInput('');
    if (onPlaceChange) onPlaceChange('');
    // Auto open place suggestions for the selected city
    setTimeout(async () => {
      const places = await searchPlaces(selectedCity, '');
      setPlaceSuggestions(places);
      setShowPlaceDropdown(true);
    }, 150);
  };

  const handleCityClear = () => {
    setCityInput('');
    setShowCityDropdown(false);
    setCitySuggestions([]);
    if (onCityChange) onCityChange('');
    // Reset place
    setPlaceInput('');
    if (onPlaceChange) onPlaceChange('');
    setPlaceSuggestions([]);
  };

  // Place Handlers
  const handlePlaceSelect = (selectedPlace) => {
    setPlaceInput(selectedPlace);
    setShowPlaceDropdown(false);
    if (onPlaceChange) onPlaceChange(selectedPlace);
  };

  const handlePlaceClear = () => {
    setPlaceInput('');
    if (onPlaceChange) onPlaceChange('');
    searchPlaces(city, '').then((p) => setPlaceSuggestions(p));
  };

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ display: 'grid', gridTemplateColumns: layout === 'grid' ? 'repeat(auto-fit, minmax(200px, 1fr))' : '1fr', gap: '14px' }}>
        
        {/* Field 1: City */}
        <AutocompleteField
          label={cityLabel}
          value={cityInput}
          placeholder={cityPlaceholder}
          disabled={false}
          icon="📍"
          loading={cityLoading}
          suggestions={citySuggestions}
          showDropdown={showCityDropdown && !cityLoading}
          highlightIndex={cityHighlight}
          dropdownRef={cityDropdownRef}
          emptyMessage={`Koi city nahi mili — "${cityInput}"`}
          onChange={(val) => { setCityInput(val); setShowCityDropdown(true); }}
          onSelect={handleCitySelect}
          onClear={handleCityClear}
          onKeyDown={(e) => handleKeyNav(e, citySuggestions, cityHighlight, setCityHighlight, handleCitySelect, setShowCityDropdown)}
          onFocus={() => { if (citySuggestions.length) setShowCityDropdown(true); }}
          setHighlightIndex={setCityHighlight}
        />

        {/* Field 2: Place (Dependent on City) */}
        <AutocompleteField
          label={placeLabel}
          value={placeInput}
          placeholder={placePlaceholder}
          disabled={!city}
          icon="🏠"
          loading={placeLoading}
          suggestions={placeSuggestions}
          showDropdown={showPlaceDropdown && !!city && !placeLoading}
          highlightIndex={placeHighlight}
          dropdownRef={placeDropdownRef}
          emptyMessage={`Koi jagah nahi mili — "${placeInput}"`}
          onChange={(val) => { setPlaceInput(val); setShowPlaceDropdown(true); if (onPlaceChange) onPlaceChange(val); }}
          onSelect={handlePlaceSelect}
          onClear={handlePlaceClear}
          onKeyDown={(e) => handleKeyNav(e, placeSuggestions, placeHighlight, setPlaceHighlight, handlePlaceSelect, setShowPlaceDropdown)}
          onFocus={async () => {
            if (city) {
              const places = await searchPlaces(city, placeInput);
              setPlaceSuggestions(places);
              setShowPlaceDropdown(true);
            }
          }}
          setHighlightIndex={setPlaceHighlight}
        />
      </div>
    </>
  );
}
