/**
 * Leaderboard.jsx — Global rankings widget.
 * Tabs: Daily | Weekly | All-Time
 * Fetches from getGlobalLeaderboard() Stitch backend function.
 *
 * Data flow: Tab click → getGlobalLeaderboard(limit, timeFrame)
 *            → Stitch MongoDB aggregation → sorted entries rendered
 */
import React, { useState, useEffect, useCallback } from 'react';
import { getGlobalLeaderboard } from '../services/stitchService';

const TABS = [
  { id: 'daily',    label: 'Daily' },
  { id: 'weekly',   label: 'Weekly' },
  { id: 'all_time', label: 'All Time' },
];

const RANK_STYLES = {
  1: { icon: '🥇', color: '#ffd700' },
  2: { icon: '🥈', color: '#c0c0c0' },
  3: { icon: '🥉', color: '#cd7f32' },
};

export default function Leaderboard({ onClose }) {
  const [activeTab, setActiveTab] = useState('all_time');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLeaderboard = useCallback(async (timeFrame) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getGlobalLeaderboard(15, timeFrame);
      setEntries(data);
    } catch (err) {
      setError('Failed to load leaderboard. Please try again.');
      console.error('[Leaderboard]', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(activeTab);
  }, [activeTab, fetchLeaderboard]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
  };

  return (
    <div
      id="leaderboard-panel"
      className="w-full max-w-2xl mx-auto animate-slide-up"
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            🏆 Global Leaderboard
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Top typists across the world, ranked by WPM
          </p>
        </div>
        {onClose && (
          <button
            id="leaderboard-close-btn"
            onClick={onClose}
            className="btn btn-ghost"
            aria-label="Close leaderboard"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Tabs ── */}
      <div
        className="flex rounded-xl p-1 mb-6 gap-1"
        style={{ background: 'var(--bg-card)' }}
        role="tablist"
        aria-label="Leaderboard time filters"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`leaderboard-tab-${tab.id}`}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? 'text-black'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={activeTab === tab.id ? { background: 'var(--neon-yellow)' } : {}}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Loading skeleton ── */}
      {loading && (
        <div className="space-y-2" aria-label="Loading leaderboard">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-xl" style={{ background: 'var(--bg-card)' }}>
              <div className="shimmer w-8 h-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="shimmer h-4 w-32 rounded" />
                <div className="shimmer h-3 w-20 rounded" />
              </div>
              <div className="shimmer h-6 w-16 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* ── Error state ── */}
      {error && !loading && (
        <div
          className="text-center py-12"
          style={{ color: 'var(--neon-red)' }}
        >
          <p className="text-4xl mb-3">⚠️</p>
          <p className="text-sm">{error}</p>
          <button
            className="btn btn-ghost mt-4"
            onClick={() => fetchLeaderboard(activeTab)}
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Leaderboard entries ── */}
      {!loading && !error && (
        <div className="space-y-2" role="list" aria-label="Leaderboard rankings">
          {entries.map((entry, idx) => {
            const rank = idx + 1;
            const rankStyle = RANK_STYLES[rank];
            const isTop3 = rank <= 3;

            return (
              <div
                key={entry.user_id || idx}
                id={`leaderboard-entry-${rank}`}
                role="listitem"
                className="flex items-center gap-4 p-4 rounded-xl transition-all duration-200 hover:scale-[1.01] cursor-default"
                style={{
                  background: isTop3
                    ? `rgba(226,183,20,${0.08 - idx * 0.02})`
                    : 'var(--bg-card)',
                  border: isTop3
                    ? `1px solid rgba(226,183,20,${0.3 - idx * 0.08})`
                    : '1px solid var(--bg-elevated)',
                }}
              >
                {/* Rank */}
                <div className="w-10 text-center flex-shrink-0">
                  {rankStyle ? (
                    <span className="text-xl" aria-label={`Rank ${rank}`}>
                      {rankStyle.icon}
                    </span>
                  ) : (
                    <span
                      className="text-sm font-bold font-mono tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label={`Rank ${rank}`}
                    >
                      #{rank}
                    </span>
                  )}
                </div>

                {/* Avatar */}
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                  style={{
                    background: isTop3 ? 'rgba(226,183,20,0.2)' : 'var(--bg-elevated)',
                    color: isTop3 ? 'var(--neon-yellow)' : 'var(--text-muted)',
                    border: isTop3 ? '1px solid rgba(226,183,20,0.4)' : '1px solid rgba(255,255,255,0.06)',
                  }}
                  aria-hidden="true"
                >
                  {(entry.username?.[0] || '?').toUpperCase()}
                </div>

                {/* Name + badges */}
                <div className="flex-1 min-w-0">
                  <p
                    className="font-semibold text-sm truncate"
                    style={{ color: isTop3 ? 'var(--neon-yellow)' : 'var(--text-primary)' }}
                  >
                    {entry.username}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {entry.badges?.slice(0, 2).map((b) => (
                      <span
                        key={b}
                        className="badge-pill"
                        style={{
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-muted)',
                          fontSize: '9px',
                          padding: '2px 6px',
                        }}
                      >
                        {b.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                {/* WPM + Accuracy */}
                <div className="text-right flex-shrink-0">
                  <p
                    className="font-bold text-lg stat-value tabular-nums"
                    style={{ color: isTop3 ? 'var(--neon-yellow)' : 'var(--text-primary)' }}
                    aria-label={`${entry.wpm} WPM`}
                  >
                    {entry.wpm}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {entry.accuracy}% acc
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && !error && entries.length === 0 && (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No entries yet for this time period. Be the first!
          </p>
        </div>
      )}
    </div>
  );
}
