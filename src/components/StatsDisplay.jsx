/**
 * StatsDisplay.jsx — Live WPM / Accuracy / Timer strip.
 * Renders above the typing field and updates in real-time.
 * Numbers use tabular-nums monospace for stable layout (no shifts).
 */
import React from 'react';

export default function StatsDisplay({ wpm, accuracy, timeLeft, duration, isActive, testComplete }) {
  const progress = ((duration - timeLeft) / duration) * 100;

  return (
    <div id="stats-display" className="w-full animate-fade-in">
      {/* ── Stat numbers ── */}
      <div className="flex items-center justify-center gap-12 mb-4">
        <StatItem
          id="stat-wpm"
          label="wpm"
          value={wpm}
          color={wpm >= 80 ? 'var(--neon-green)' : wpm >= 50 ? 'var(--neon-yellow)' : 'var(--text-primary)'}
          active={isActive}
        />
        <StatItem
          id="stat-accuracy"
          label="acc"
          value={`${accuracy}%`}
          color={accuracy >= 95 ? 'var(--neon-green)' : accuracy >= 80 ? 'var(--neon-yellow)' : 'var(--neon-red)'}
          active={isActive}
        />
        <StatItem
          id="stat-timer"
          label="time"
          value={timeLeft}
          color={timeLeft <= 5 ? 'var(--neon-red)' : 'var(--text-primary)'}
          active={isActive}
          urgent={timeLeft <= 5 && isActive}
        />
      </div>

      {/* ── Progress bar ── */}
      <div
        className="progress-bar w-full"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Test progress"
      >
        <div
          className="progress-fill transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function StatItem({ id, label, value, color, active, urgent }) {
  return (
    <div id={id} className="flex flex-col items-center gap-0.5">
      <span
        className="stat-value text-4xl font-bold tabular-nums leading-none transition-all duration-300"
        style={{
          color,
          textShadow: urgent ? `0 0 16px ${color}` : 'none',
          fontFamily: "'Roboto Mono', monospace",
          transform: urgent ? 'scale(1.08)' : 'scale(1)',
        }}
      >
        {active || value !== 0 ? value : '—'}
      </span>
      <span
        className="text-xs uppercase tracking-widest font-medium"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </span>
    </div>
  );
}
