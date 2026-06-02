/**
 * Header.jsx — Navigation bar with mode selector tabs.
 * Supports: Words | Quotes | Code modes.
 * Also shows Auth status and links to Leaderboard / Multiplayer.
 */
import React from 'react';

const MODES = [
  { id: 'words',  label: 'Words',  icon: '📝' },
  { id: 'quotes', label: 'Quotes', icon: '💬' },
  { id: 'code',   label: 'Code',   icon: '💻' },
];

const DURATIONS = [15, 30, 60, 120];

export default function Header({
  mode,
  duration,
  onModeChange,
  onDurationChange,
  onLeaderboardOpen,
  onMultiplayerOpen,
  currentView,
  onViewChange,
}) {
  return (
    <header
      id="main-header"
      className="sticky top-0 z-50"
      style={{
        background: 'rgba(14,14,14,0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6 flex-wrap">

        {/* ── Brand ── */}
        <button
          id="nav-brand"
          onClick={() => onViewChange('test')}
          className="flex items-center gap-2 group"
          aria-label="TypeFlow home"
        >
          <span className="text-2xl select-none">⌨️</span>
          <span
            className="text-xl font-bold tracking-tight gradient-text"
            style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
          >
            TypeFlow
          </span>
        </button>

        {/* ── Mode Tabs ── */}
        {currentView === 'test' && (
          <nav
            id="mode-tabs"
            aria-label="Typing test modes"
            className="flex items-center gap-1 rounded-xl p-1"
            style={{ background: 'var(--bg-card)' }}
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                id={`mode-tab-${m.id}`}
                onClick={() => onModeChange(m.id)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 ${
                  mode === m.id
                    ? 'text-black'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={mode === m.id ? { background: 'var(--neon-yellow)' } : {}}
                aria-pressed={mode === m.id}
              >
                <span className="text-xs">{m.icon}</span>
                {m.label}
              </button>
            ))}
          </nav>
        )}

        {/* ── Duration Tabs (words mode only) ── */}
        {currentView === 'test' && mode === 'words' && (
          <div
            id="duration-tabs"
            className="flex items-center gap-1"
            role="group"
            aria-label="Test duration"
          >
            {DURATIONS.map((d) => (
              <button
                key={d}
                id={`duration-${d}`}
                onClick={() => onDurationChange(d)}
                className={`px-3 py-1 rounded-lg text-sm font-mono font-medium transition-all duration-150 ${
                  duration === d
                    ? 'text-[var(--neon-yellow)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                aria-pressed={duration === d}
              >
                {d}s
              </button>
            ))}
          </div>
        )}

        {/* ── Right actions ── */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            id="nav-leaderboard"
            onClick={onLeaderboardOpen}
            className={`btn btn-ghost text-sm gap-1.5 ${currentView === 'leaderboard' ? 'text-[var(--neon-yellow)]' : ''}`}
            aria-label="Open leaderboard"
          >
            <span>🏆</span>
            <span className="hidden sm:inline">Leaderboard</span>
          </button>

          <button
            id="nav-multiplayer"
            onClick={onMultiplayerOpen}
            className={`btn btn-ghost text-sm gap-1.5 ${currentView === 'multiplayer' ? 'text-[var(--neon-yellow)]' : ''}`}
            aria-label="Open multiplayer"
          >
            <span>⚡</span>
            <span className="hidden sm:inline">Multiplayer</span>
          </button>

          <button
            id="nav-profile"
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all hover:opacity-80"
            style={{ background: 'var(--neon-yellow)', color: 'var(--bg-primary)' }}
            aria-label="User profile"
          >
            G
          </button>
        </div>
      </div>
    </header>
  );
}
