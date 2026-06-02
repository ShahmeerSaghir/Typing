/**
 * BadgesDisplay.jsx — Achievement badges panel.
 * Shows unlocked and locked badges from the user's profile.
 * Badge data originates from the `users.badges` array in Stitch.
 */
import React from 'react';
import { BADGE_DEFINITIONS } from '../data/wordLists';

const NEON_COLORS = {
  'neon-yellow': { bg: 'rgba(226,183,20,0.15)', border: 'rgba(226,183,20,0.4)', text: '#e2b714' },
  'neon-green':  { bg: 'rgba(105,219,124,0.15)', border: 'rgba(105,219,124,0.4)', text: '#69db7c' },
  'neon-red':    { bg: 'rgba(255,95,95,0.15)',   border: 'rgba(255,95,95,0.4)',   text: '#ff5f5f' },
  'neon-blue':   { bg: 'rgba(77,171,247,0.15)',  border: 'rgba(77,171,247,0.4)',  text: '#4dabf7' },
  'neon-purple': { bg: 'rgba(204,93,232,0.15)',  border: 'rgba(204,93,232,0.4)',  text: '#cc5de8' },
  'neon-cyan':   { bg: 'rgba(59,201,219,0.15)',  border: 'rgba(59,201,219,0.4)',  text: '#3bc9db' },
};

export default function BadgesDisplay({ unlockedBadgeIds = [] }) {
  return (
    <div id="badges-display">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Achievements
        </h3>
        <span className="text-xs badge-pill" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
          {unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {BADGE_DEFINITIONS.map((badge) => {
          const isUnlocked = unlockedBadgeIds.includes(badge.id);
          const colors = NEON_COLORS[badge.color] || NEON_COLORS['neon-yellow'];

          return (
            <div
              key={badge.id}
              id={`badge-${badge.id}`}
              className="rounded-xl p-3 flex flex-col items-center gap-2 text-center transition-all duration-200"
              style={{
                background: isUnlocked ? colors.bg : 'var(--bg-elevated)',
                border: `1px solid ${isUnlocked ? colors.border : 'rgba(255,255,255,0.06)'}`,
                opacity: isUnlocked ? 1 : 0.45,
                filter: isUnlocked ? 'none' : 'grayscale(0.8)',
              }}
              title={badge.description}
              aria-label={`${badge.name}: ${badge.description}. ${isUnlocked ? 'Unlocked' : 'Locked'}`}
            >
              <span className="text-2xl">{badge.icon}</span>
              <div>
                <p
                  className="text-xs font-semibold leading-tight"
                  style={{ color: isUnlocked ? colors.text : 'var(--text-muted)' }}
                >
                  {badge.name}
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                  {badge.description}
                </p>
              </div>

              {isUnlocked && (
                <span
                  className="badge-pill text-xs"
                  style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
                >
                  Unlocked ✓
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
