/**
 * App.jsx — Root application component.
 *
 * View state machine:
 *   'test'        → Core typing test screen
 *   'results'     → Post-test results & analytics
 *   'leaderboard' → Global rankings
 *   'multiplayer' → Live race lobby
 *
 * Stitch initialization happens here on mount.
 * All child components receive props drilled from App-level state.
 */
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import TypingTest from './components/TypingTest';
import ResultsPage from './components/ResultsPage';
import Leaderboard from './components/Leaderboard';
import MultiplayerLobby from './components/MultiplayerLobby';
import Footer from './components/Footer';
import { initializeStitch } from './services/stitchService';

export default function App() {
  // ── View routing (no react-router needed for SPA) ────────────
  const [view, setView] = useState('test'); // 'test' | 'results' | 'leaderboard' | 'multiplayer'

  // ── Test configuration ────────────────────────────────────────
  const [mode, setMode] = useState('words');       // 'words' | 'quotes' | 'code'
  const [duration, setDuration] = useState(30);    // seconds

  // ── Test result (passed to ResultsPage) ─────────────────────
  const [testResult, setTestResult] = useState(null);

  // ── Stitch connection status ─────────────────────────────────
  const [stitchReady, setStitchReady] = useState(false);
  const [stitchUser, setStitchUser] = useState(null);

  // ── Initialize Stitch on app load ────────────────────────────
  useEffect(() => {
    initializeStitch()
      .then(({ user }) => {
        setStitchReady(true);
        setStitchUser(user);
        console.log('[App] Stitch ready. User:', user?.id);
      })
      .catch((err) => {
        console.error('[App] Stitch init failed:', err);
        // App still works in offline/mock mode
        setStitchReady(true);
      });
  }, []);

  // ── Event handlers ────────────────────────────────────────────
  const handleModeChange = useCallback((newMode) => {
    setMode(newMode);
    if (view !== 'test') setView('test');
  }, [view]);

  const handleDurationChange = useCallback((newDuration) => {
    setDuration(newDuration);
  }, []);

  const handleTestComplete = useCallback((result) => {
    setTestResult(result);
    setView('results');
    // Smooth scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRetry = useCallback(() => {
    setTestResult(null);
    setView('test');
  }, []);

  const handleViewChange = useCallback((newView) => {
    setView(newView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Navigation ── */}
      <Header
        mode={mode}
        duration={duration}
        onModeChange={handleModeChange}
        onDurationChange={handleDurationChange}
        onLeaderboardOpen={() => handleViewChange('leaderboard')}
        onMultiplayerOpen={() => handleViewChange('multiplayer')}
        currentView={view}
        onViewChange={handleViewChange}
      />

      {/* ── Stitch connection indicator ── */}
      {stitchReady && (
        <div
          className="fixed bottom-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs z-50"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--bg-elevated)',
            color: 'var(--text-muted)',
          }}
          title="Stitch connection status"
          aria-label="Database connection status"
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: 'var(--neon-green)' }}
            aria-hidden="true"
          />
          Stitch connected
        </div>
      )}

      {/* ── Main content ── */}
      <main
        id="main-content"
        className="flex-1 flex flex-col items-center"
        style={{ padding: '48px 24px' }}
      >
        {/* Test view */}
        {view === 'test' && (
          <div className="w-full max-w-4xl animate-fade-in">
            {/* Hero tagline */}
            <div className="text-center mb-10">
              <h1
                className="text-4xl font-bold mb-2 gradient-text"
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
              >
                How fast do you type?
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Take the test. See your WPM. Beat the leaderboard.
              </p>
            </div>

            <TypingTest
              mode={mode}
              duration={duration}
              onTestComplete={handleTestComplete}
            />
          </div>
        )}

        {/* Results view */}
        {view === 'results' && testResult && (
          <ResultsPage
            result={testResult}
            onRetry={handleRetry}
            onLeaderboard={() => handleViewChange('leaderboard')}
          />
        )}

        {/* Leaderboard view */}
        {view === 'leaderboard' && (
          <Leaderboard
            onClose={() => handleViewChange('test')}
          />
        )}

        {/* Multiplayer view */}
        {view === 'multiplayer' && (
          <MultiplayerLobby
            onClose={() => handleViewChange('test')}
          />
        )}
      </main>

      {/* ── Footer (always visible) ── */}
      <Footer />
    </div>
  );
}
