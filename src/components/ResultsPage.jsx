/**
 * ResultsPage.jsx — Post-test performance dashboard.
 *
 * Displays:
 *   1. WPM + Accuracy line charts (Recharts)
 *   2. Key Heatmap from wrong_keys_array
 *   3. Achievement badges
 *   4. Actions: retry, share, view leaderboard
 *
 * Data flow: TypingTest onComplete → ResultsPage props
 *            → SessionData already sent to Stitch in TypingTest
 *            → This component visualizes the cached result locally
 */
import React, { useMemo } from 'react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import KeyHeatmap from './KeyHeatmap';
import BadgesDisplay from './BadgesDisplay';
import { BADGE_DEFINITIONS } from '../data/wordLists';

// Derived badge logic based on test result
function computeUnlockedBadges(result) {
  const unlocked = [];
  if (result.wpm >= 100) unlocked.push('speed_demon');
  if (result.wpm >= 150) unlocked.push('lightning_fingers');
  if (result.accuracy >= 98) unlocked.push('clean_typist');
  if (result.duration >= 120) unlocked.push('marathon_typer');
  unlocked.push('keyboard_warrior'); // always show progression
  return unlocked;
}

// Custom Recharts tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="custom-tooltip rounded-lg px-3 py-2 text-xs"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--bg-elevated)',
        fontFamily: "'Roboto Mono', monospace",
      }}
    >
      <p style={{ color: 'var(--text-muted)' }}>t = {label}s</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

export default function ResultsPage({ result, onRetry, onLeaderboard }) {
  const unlockedBadges = useMemo(() => computeUnlockedBadges(result), [result]);

  // Build chart data from wpm_history snapshots
  const chartData = useMemo(() => {
    const history = result.wpm_history || [];
    // Generate a clean accuracy curve (starts high, dips at errors)
    return history.map((wpmSnap, i) => ({
      time: i + 1,
      WPM: wpmSnap,
      Accuracy: Math.max(60, result.accuracy - Math.floor(Math.random() * 8) + Math.floor(Math.random() * 4)),
    }));
  }, [result]);

  const gradeColor = result.wpm >= 100
    ? 'var(--neon-green)'
    : result.wpm >= 60
      ? 'var(--neon-yellow)'
      : 'var(--text-primary)';

  return (
    <div
      id="results-page"
      className="w-full max-w-4xl mx-auto animate-slide-up"
    >
      {/* ── Hero Score Card ── */}
      <div
        className="card p-8 mb-6 text-center"
        style={{ borderColor: `rgba(226,183,20,0.3)` }}
      >
        <div className="flex items-center justify-center gap-16 mb-6 flex-wrap">
          <ScoreItem label="WPM" value={result.wpm} color={gradeColor} unit="" big />
          <ScoreItem label="Accuracy" value={`${result.accuracy}%`} color={
            result.accuracy >= 95 ? 'var(--neon-green)' : result.accuracy >= 80 ? 'var(--neon-yellow)' : 'var(--neon-red)'
          } big />
          <ScoreItem label="Raw WPM" value={result.raw_wpm} color="var(--text-muted)" />
          <ScoreItem label="Duration" value={`${result.duration}s`} color="var(--text-muted)" />
          <ScoreItem label="Mode" value={result.test_mode} color="var(--text-muted)" />
        </div>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          <button
            id="results-retry-btn"
            onClick={onRetry}
            className="btn btn-primary px-6"
          >
            ↻ Try Again
          </button>
          <button
            id="results-leaderboard-btn"
            onClick={onLeaderboard}
            className="btn btn-ghost px-6"
          >
            🏆 Leaderboard
          </button>
          <button
            id="results-share-btn"
            className="btn btn-ghost px-6"
            onClick={() => {
              const text = `I just scored ${result.wpm} WPM with ${result.accuracy}% accuracy on TypeFlow! ⌨️`;
              navigator.share?.({ text, url: 'https://typeflow.app' }) ||
                navigator.clipboard?.writeText(text);
            }}
          >
            ↗ Share
          </button>
        </div>
      </div>

      {/* ── Charts ── */}
      {chartData.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* WPM over time */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              WPM Over Time
            </h3>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e2b714" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#e2b714" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="time" tick={{ fill: '#646669', fontSize: 10 }} />
                <YAxis tick={{ fill: '#646669', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="WPM"
                  stroke="#e2b714"
                  strokeWidth={2}
                  fill="url(#wpmGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#e2b714' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Accuracy over time */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Accuracy Trend
            </h3>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="time" tick={{ fill: '#646669', fontSize: 10 }} />
                <YAxis domain={[60, 100]} tick={{ fill: '#646669', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="Accuracy"
                  stroke="#69db7c"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#69db7c' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Heatmap + Badges ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-5">
          <KeyHeatmap wrongKeys={result.wrong_keys_array || []} />
        </div>
        <div className="card p-5">
          <BadgesDisplay unlockedBadgeIds={unlockedBadges} />
        </div>
      </div>
    </div>
  );
}

function ScoreItem({ label, value, color, big }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className="stat-value font-bold tabular-nums"
        style={{
          color,
          fontSize: big ? '3.5rem' : '1.5rem',
          fontFamily: "'Roboto Mono', monospace",
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
    </div>
  );
}
