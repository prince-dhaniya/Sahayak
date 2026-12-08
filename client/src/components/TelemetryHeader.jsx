import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function TelemetryHeader({ onOpenCommandPalette }) {
  const { userCity, setIsCityModalOpen } = useAuth();

  return (
    <div style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', padding: '6px 20px', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <button
          onClick={() => setIsCityModalOpen(true)}
          style={{
            background: 'transparent',
            border: '1px dashed #94a3b8',
            borderRadius: '6px',
            padding: '2px 10px',
            cursor: 'pointer',
            fontSize: '0.8rem',
            color: '#334155',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
          title="Click to change your city"
        >
          City: <strong style={{ color: '#0f172a' }}>{userCity || 'Select City'}</strong>
          <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: '4px' }}>▼</span>
        </button>
      </div>
      <div>
        <button
          onClick={onOpenCommandPalette}
          style={{ background: '#e2e8f0', border: 'none', padding: '3px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer', color: '#334155' }}
        >
          (Quick Command (Ctrl+K))
        </button>
      </div>
    </div>
  );
}
