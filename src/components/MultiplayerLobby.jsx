/**
 * MultiplayerLobby.jsx — Real-time multiplayer race UI.
 *
 * Uses useStitchLobby hook which watches the MongoDB `multiplayer_lobbies`
 * document via Stitch change streams.
 *
 * Data flow:
 *   Each player types → updateProgress() (throttled 500ms)
 *   → MongoDB update → Stitch Watch fires
 *   → all clients receive updated `lobby` → progress bars animate
 */
import React, { useState, useEffect } from 'react';
import { useStitchLobby } from '../hooks/useStitchLobby';
import { generateWordList } from '../data/wordLists';

// Color palette for up to 6 simultaneous players
const PLAYER_COLORS = [
  { bar: 'var(--neon-yellow)', bg: 'rgba(226,183,20,0.1)', border: 'rgba(226,183,20,0.3)' },
  { bar: 'var(--neon-blue)',   bg: 'rgba(77,171,247,0.1)',  border: 'rgba(77,171,247,0.3)' },
  { bar: 'var(--neon-green)',  bg: 'rgba(105,219,124,0.1)', border: 'rgba(105,219,124,0.3)' },
  { bar: 'var(--neon-purple)', bg: 'rgba(204,93,232,0.1)',  border: 'rgba(204,93,232,0.3)' },
  { bar: 'var(--neon-red)',    bg: 'rgba(255,95,95,0.1)',   border: 'rgba(255,95,95,0.3)' },
  { bar: 'var(--neon-cyan)',   bg: 'rgba(59,201,219,0.1)',  border: 'rgba(59,201,219,0.3)' },
];

const SHARED_PARAGRAPH = generateWordList(40, 'words').join(' ');

export default function MultiplayerLobby({ onClose }) {
  const {
    lobby,
    currentUserId,
    status,
    error,
    joinLobby,
    updateProgress,
    leaveLobby,
  } = useStitchLobby();

  const [lobbyInput, setLobbyInput] = useState('');
  const [showCreateJoin, setShowCreateJoin] = useState(true);

  // Mock player list for rich demo when lobby is null
  const mockPlayers = [
    { user_id: 'you',    username: 'You',          progress: 34, wpm: 72,  finished: false },
    { user_id: 'p2',     username: 'velocity_v',   progress: 61, wpm: 118, finished: false },
    { user_id: 'p3',     username: 'swift_fingers', progress: 45, wpm: 89, finished: false },
    { user_id: 'p4',     username: 'qwerty_king',  progress: 78, wpm: 143, finished: false },
  ];

  const players = lobby?.players_list?.length
    ? lobby.players_list
    : mockPlayers;

  const lobbyId = lobby?.lobby_id;
  const lobbyStatus = lobby?.status || (status === 'waiting' ? 'waiting' : 'demo');

  // ── Simulate live progress for demo ─────────────────────────
  const [demoProgress, setDemoProgress] = useState(mockPlayers.map((p) => p.progress));

  useEffect(() => {
    if (lobby) return; // real data takes over
    const id = setInterval(() => {
      setDemoProgress((prev) =>
        prev.map((p, i) => Math.min(100, p + Math.floor(Math.random() * (i === 0 ? 2 : 4))))
      );
    }, 700);
    return () => clearInterval(id);
  }, [lobby]);

  const displayPlayers = lobby
    ? players
    : mockPlayers.map((p, i) => ({ ...p, progress: demoProgress[i] }));

  const handleCreate = async () => {
    await joinLobby(null, SHARED_PARAGRAPH);
    setShowCreateJoin(false);
  };

  const handleJoin = async () => {
    if (!lobbyInput.trim()) return;
    await joinLobby(lobbyInput.trim(), SHARED_PARAGRAPH);
    setShowCreateJoin(false);
  };

  const handleLeave = () => {
    leaveLobby();
    setShowCreateJoin(true);
  };

  return (
    <div
      id="multiplayer-lobby"
      className="w-full max-w-3xl mx-auto animate-slide-up"
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            ⚡ Live Multiplayer
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Race against other typists in real time — powered by Stitch watch streams
          </p>
        </div>
        {onClose && (
          <button
            id="multiplayer-close-btn"
            onClick={onClose}
            className="btn btn-ghost"
            aria-label="Close multiplayer"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Status badge ── */}
      <div className="flex items-center gap-3 mb-6">
        <span
          className="flex items-center gap-2 badge-pill text-xs"
          style={{
            background: lobbyStatus === 'active' ? 'rgba(105,219,124,0.15)' : 'rgba(226,183,20,0.15)',
            color: lobbyStatus === 'active' ? 'var(--neon-green)' : 'var(--neon-yellow)',
            border: `1px solid ${lobbyStatus === 'active' ? 'rgba(105,219,124,0.4)' : 'rgba(226,183,20,0.4)'}`,
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: lobbyStatus === 'active' ? 'var(--neon-green)' : 'var(--neon-yellow)' }}
          />
          {lobbyStatus === 'active' ? 'Race in progress' :
           lobbyStatus === 'waiting' ? `Waiting for players (${players.length}/6)` :
           lobbyStatus === 'demo' ? 'Live demo — join a real race below' :
           lobbyStatus === 'finished' ? 'Race finished' : 'Connecting…'}
        </span>

        {lobbyId && (
          <span
            className="badge-pill text-xs font-mono"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
          >
            Room: {lobbyId.slice(-8)}
          </span>
        )}
      </div>

      {/* ── Error state ── */}
      {error && (
        <div
          className="p-4 rounded-xl mb-6 text-sm"
          style={{ background: 'rgba(255,95,95,0.1)', border: '1px solid rgba(255,95,95,0.3)', color: 'var(--neon-red)' }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* ── Race track ── */}
      <div
        id="race-track"
        className="card p-6 mb-6"
        aria-label="Race progress for all players"
      >
        <h2 className="text-sm font-semibold mb-5" style={{ color: 'var(--text-muted)' }}>
          RACE PROGRESS
        </h2>

        <div className="space-y-5">
          {displayPlayers.map((player, idx) => {
            const colors = PLAYER_COLORS[idx % PLAYER_COLORS.length];
            const isYou = player.user_id === currentUserId || player.user_id === 'you';
            const progress = player.progress ?? 0;

            return (
              <div
                key={player.user_id}
                id={`player-lane-${idx}`}
                aria-label={`${player.username}: ${Math.round(progress)}% complete, ${player.wpm} WPM`}
              >
                {/* Label row */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ background: colors.bg, color: colors.bar, border: `1px solid ${colors.border}` }}
                      aria-hidden="true"
                    >
                      {(player.username?.[0] || '?').toUpperCase()}
                    </div>
                    <span
                      className="text-sm font-medium"
                      style={{ color: isYou ? colors.bar : 'var(--text-primary)' }}
                    >
                      {player.username}{isYou ? ' (you)' : ''}
                    </span>
                    {player.finished && (
                      <span className="badge-pill text-xs" style={{ background: colors.bg, color: colors.bar }}>
                        ✓ Finished
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {Math.round(progress)}%
                    </span>
                    <span
                      className="text-sm font-bold font-mono tabular-nums"
                      style={{ color: colors.bar }}
                    >
                      {player.wpm} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>wpm</span>
                    </span>
                  </div>
                </div>

                {/* Progress track */}
                <div className="relative player-bar">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${progress}%`,
                      background: `linear-gradient(90deg, ${colors.bar}cc, ${colors.bar})`,
                      boxShadow: `0 0 8px ${colors.bar}66`,
                    }}
                  />
                  {/* Car icon at tip */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 text-sm"
                    style={{ left: `calc(${progress}% - 10px)`, transition: 'left 0.5s ease-out' }}
                    aria-hidden="true"
                  >
                    🚗
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Finish line */}
        <div
          className="flex items-center gap-2 mt-6 text-xs"
          style={{ color: 'var(--text-subtle)' }}
        >
          <div className="flex-1 border-t" style={{ borderColor: 'var(--bg-elevated)' }} />
          <span>🏁 Finish</span>
          <div className="flex-1 border-t" style={{ borderColor: 'var(--bg-elevated)' }} />
        </div>
      </div>

      {/* ── Shared paragraph preview ── */}
      <div className="card p-4 mb-6">
        <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
          SHARED PARAGRAPH
        </p>
        <p
          className="text-sm leading-relaxed font-mono"
          style={{ color: 'var(--text-primary)', fontFamily: "'Roboto Mono', monospace" }}
        >
          {SHARED_PARAGRAPH.split(' ').slice(0, 15).join(' ')}…
        </p>
      </div>

      {/* ── Create / Join controls ── */}
      {showCreateJoin ? (
        <div className="flex items-center gap-3 flex-wrap">
          <button
            id="lobby-create-btn"
            onClick={handleCreate}
            disabled={status === 'joining'}
            className="btn btn-primary"
          >
            {status === 'joining' ? '⏳ Creating…' : '+ Create Room'}
          </button>

          <div className="flex items-center gap-2 flex-1 min-w-48">
            <input
              id="lobby-id-input"
              type="text"
              value={lobbyInput}
              onChange={(e) => setLobbyInput(e.target.value)}
              placeholder="Enter room code…"
              className="flex-1 px-4 py-2 rounded-lg text-sm font-mono outline-none transition-all"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              onFocus={(e) => (e.target.style.borderColor = 'rgba(226,183,20,0.5)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--bg-elevated)')}
              aria-label="Room code to join"
            />
            <button
              id="lobby-join-btn"
              onClick={handleJoin}
              disabled={!lobbyInput.trim() || status === 'joining'}
              className="btn btn-ghost"
            >
              Join
            </button>
          </div>
        </div>
      ) : (
        <button
          id="lobby-leave-btn"
          onClick={handleLeave}
          className="btn btn-ghost"
        >
          ← Leave Room
        </button>
      )}

      {/* ── Connected note ── */}
      <p className="text-xs text-center mt-4" style={{ color: 'var(--text-subtle)' }}>
        Progress synced via Stitch real-time watch streams · Low latency MongoDB changeStreams
      </p>
    </div>
  );
}
