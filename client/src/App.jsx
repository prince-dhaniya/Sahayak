/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Main Client Application (App.jsx)
 * ─────────────────────────────────────────────────────────────
 *  Senior Full-Stack MERN Architecture:
 *  - React Router v7 with active route management
 *  - Centralized AuthContext for JWT state and location filtering
 *  - Dynamic Location-First filtering across all cities in India
 *  - Global Command Palette (Ctrl+K / Cmd+K)
 *  - Global City Picker Modal
 * ─────────────────────────────────────────────────────────────
 */

import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import TelemetryHeader from './components/TelemetryHeader';
import CommandPalette from './components/CommandPalette';
import CityPickerModal from './components/CityPickerModal';

// Pages
import Home from './pages/Home';
import Directory from './pages/Directory';
import PostRequest from './pages/PostRequest';
import SOSPage from './pages/SOSPage';
import Dashboard from './pages/Dashboard';
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';

function MainLayout() {
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const { isCityModalOpen, setIsCityModalOpen } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#f8fafc' }}>
      {/* Top Telemetry Header (City, Network, Command Palette trigger) */}
      <TelemetryHeader onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />

      {/* Sticky Navigation Bar */}
      <Navbar onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />

      {/* Main Content Router */}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/directory" element={<Directory />} />
          <Route path="/post-request" element={<PostRequest />} />
          <Route path="/sos" element={<SOSPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <Footer />

      {/* Global City Picker Modal */}
      <CityPickerModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
      />

      {/* Command Palette Modal (Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}
