import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const { setIsCityModalOpen } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClose ? onClose() : null;
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    { label: ' Change City / Location', action: () => setIsCityModalOpen(true) },
    { label: ' Trigger SOS Emergency', action: () => navigate('/sos') },
    { label: ' Browse Worker Directory', action: () => navigate('/directory') },
    { label: ' Post a New Help Request', action: () => navigate('/post-request') },
    { label: ' View My Dashboard', action: () => navigate('/dashboard') },
  ].filter(a => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', paddingTop: '100px', zIndex: 9999 }}>
      <div style={{ background: 'white', width: '90%', maxWidth: '500px', borderRadius: '12px', padding: '16px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        <input
          type="text"
          placeholder="Type a command or search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '1rem', outline: 'none', boxSizing: 'border-box' }}
        />
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {actions.map((item, idx) => (
            <button
              key={idx}
              onClick={() => { item.action(); onClose(); }}
              style={{ textAlign: 'left', padding: '10px 14px', background: '#f8fafc', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.95rem' }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

