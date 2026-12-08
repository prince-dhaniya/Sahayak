/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Top Navigation Bar (components/Navbar.jsx)
 * ─────────────────────────────────────────────────────────────
 */

import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SahayakLogo from './SahayakLogo';

export default function Navbar() {
  const { user, userCity, logout, setIsCityModalOpen } = useAuth();
  const navigate = useNavigate();

  const getLinkStyle = ({ isActive }) => ({
    textDecoration: 'none',
    color: isActive ? '#089669ff' : '#334155',
    fontWeight: isActive ? 700 : 500,
    fontSize: '0.95rem',
    padding: '6px 10px',
    borderRadius: '6px',
    background: isActive ? '#ecfdf5' : 'transparent',
    transition: 'all 0.15s',
  });

  return (
    <header style={{
      background: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
      padding: '12px 24px',
      position: 'sticky',
      top: 0,
      zIndex: 500,
      boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        {/* Brand Logo */}
        <Link to="/" style={{ textDecoration: 'none' }}>
          <SahayakLogo size={28} />
        </Link>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {user?.role === 'worker' ? (
            // Worker Navigation: Dedicated strictly to Worker Dashboard
            <>
              <NavLink to="/dashboard" style={getLinkStyle}>Worker Dashboard</NavLink>
            </>
          ) : (
            // Requester / Public Navigation
            <>
              <NavLink to="/" style={getLinkStyle}>Home</NavLink>
              <NavLink to="/directory" style={getLinkStyle}>Workers</NavLink>
              <NavLink to="/post-request" style={getLinkStyle}>Post Request</NavLink>
              <NavLink to="/dashboard" style={getLinkStyle}>Dashboard</NavLink>
              <NavLink
                to="/sos"
                style={({ isActive }) => ({
                  textDecoration: 'none',
                  color: '#dc2626',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: isActive ? '#fee2e2' : '#fef2f2',
                  border: '1px solid #fca5a5',
                  transition: 'all 0.15s',
                })}
              >
                🚨 Emergency
              </NavLink>
            </>
          )}
        </nav>

        {/* City Selector + User Auth */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {/* City Pill — always visible */}
          <button
            onClick={() => setIsCityModalOpen(true)}
            style={{
              background: userCity ? '#ecfdf5' : '#fef3c7',
              border: userCity ? '1px solid #a7f3d0' : '1px solid #fcd34d',
              padding: '5px 12px',
              borderRadius: '20px',
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: userCity ? '#065f46' : '#92400e',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
            title="Click to change your city"
          >
            {userCity || 'Select City'}
            <span style={{ fontSize: '0.65rem' }}>▼</span>
          </button>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 600 }}>
                {user.name} <span style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 400 }}>({user.role})</span>
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#475569'
                }}
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              style={{
                background: '#059669',
                color: 'white',
                padding: '8px 16px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.9rem'
              }}
            >
              Login / Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
