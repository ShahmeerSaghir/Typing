/**
 * useStitchLobby.js — Real-Time Multiplayer Lobby Hook
 *
 * Uses Google Stitch's change stream (watchLobby) to keep all
 * connected players synchronized in real-time during a typing race.
 *
 * Data flow:
 *   Player types → updatePlayerProgress() → MongoDB update
 *   → Stitch Watch change event fires for ALL connected clients
 *   → onChange callback → setLobby() → React re-render
 *   → Player progress bars animate to new positions
 *
 * Usage:
 *   const { lobby, joinLobby, updateProgress, leaveLobby, status } = useStitchLobby();
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  initializeStitch,
  createMultiplayerLobby,
  getLobby,
  updatePlayerProgress,
  watchLobby,
} from '../services/stitchService';

/** Throttle delay for progress updates (ms) — balances latency vs. DB writes */
const PROGRESS_THROTTLE_MS = 500;

/**
 * useStitchLobby()
 *
 * @returns {{
 *   lobby: Object|null,        — Current lobby document (reactive)
 *   currentUserId: string,     — The local player's user ID
 *   status: string,            — 'idle'|'joining'|'waiting'|'active'|'finished'|'error'
 *   error: string|null,        — Error message if something went wrong
 *   joinLobby: Function,       — Join or create a lobby
 *   updateProgress: Function,  — Report typing progress (throttled)
 *   leaveLobby: Function,      — Clean up and leave the lobby
 * }}
 */
export function useStitchLobby() {
  const [lobby, setLobby] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [status, setStatus] = useState('idle'); // 'idle'|'joining'|'waiting'|'active'|'finished'|'error'
  const [error, setError] = useState(null);

  // Ref for cleanup function returned by watchLobby
  const cleanupWatchRef = useRef(null);

  // Throttle ref: last time we sent a progress update
  const lastUpdateRef = useRef(0);

  // Ref for current lobby ID (avoids stale closures in callbacks)
  const lobbyIdRef = useRef(null);

  // ── Initialize Stitch on mount ──────────────────────────────────
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const { user } = await initializeStitch();
        if (mounted) {
          setCurrentUserId(user?.id || `guest_${Date.now()}`);
        }
      } catch (err) {
        console.error('[useStitchLobby] Init error:', err);
        if (mounted) {
          setError('Failed to connect to the game server. Please refresh.');
          setStatus('error');
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  // ── Cleanup watch stream on unmount ────────────────────────────
  useEffect(() => {
    return () => {
      if (cleanupWatchRef.current) {
        cleanupWatchRef.current();
        cleanupWatchRef.current = null;
      }
    };
  }, []);

  // ── Subscribe to lobby changes when lobby is set ───────────────
  useEffect(() => {
    if (!lobby?.lobby_id) return;

    // Close any existing watch stream
    if (cleanupWatchRef.current) {
      cleanupWatchRef.current();
    }

    /**
     * onChange: Called every time the lobby document changes in MongoDB.
     * Updates local state → triggers React re-render → UI reflects new player positions.
     */
    const cleanup = watchLobby(lobby.lobby_id, (updatedLobby) => {
      setLobby(updatedLobby);

      // Transition status based on lobby state machine
      if (updatedLobby.status === 'active' && status !== 'active') {
        setStatus('active');
      } else if (updatedLobby.status === 'finished' && status !== 'finished') {
        setStatus('finished');
      }
    });

    cleanupWatchRef.current = cleanup;

    return () => {
      cleanup();
    };
  }, [lobby?.lobby_id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── joinLobby ─────────────────────────────────────────────────
  /**
   * joinLobby(lobbyIdOrNull, paragraph)
   *
   * If lobbyIdOrNull is provided → join an existing lobby.
   * If null → create a new lobby as the host.
   *
   * @param {string|null} lobbyIdOrNull - Existing lobby ID or null to create
   * @param {string} paragraph - The shared paragraph for the race
   */
  const joinLobby = useCallback(async (lobbyIdOrNull, paragraph) => {
    setStatus('joining');
    setError(null);

    try {
      let targetLobbyId = lobbyIdOrNull;

      if (!targetLobbyId) {
        // Create a new lobby as host
        const { lobbyId } = await createMultiplayerLobby(currentUserId, paragraph);
        targetLobbyId = lobbyId;
        console.log('[Lobby] Created new lobby:', lobbyId);
      }

      // Fetch the lobby document
      const lobbyDoc = await getLobby(targetLobbyId);

      if (!lobbyDoc) {
        throw new Error(`Lobby ${targetLobbyId} not found.`);
      }

      lobbyIdRef.current = targetLobbyId;
      setLobby(lobbyDoc);
      setStatus('waiting');

      console.log('[Lobby] Joined lobby:', targetLobbyId);
    } catch (err) {
      console.error('[Lobby] Join error:', err);
      setError(err.message || 'Failed to join lobby. Please try again.');
      setStatus('error');
    }
  }, [currentUserId]);

  // ── updateProgress ────────────────────────────────────────────
  /**
   * updateProgress(progress, wpm)
   *
   * Reports the local player's current progress to Stitch.
   * Throttled to PROGRESS_THROTTLE_MS to avoid hammering the DB.
   *
   * @param {number} progress - 0–100 (% of paragraph completed)
   * @param {number} wpm      - Current live WPM
   */
  const updateProgress = useCallback(async (progress, wpm) => {
    const now = Date.now();
    if (now - lastUpdateRef.current < PROGRESS_THROTTLE_MS) return;
    lastUpdateRef.current = now;

    const lobbyId = lobbyIdRef.current;
    if (!lobbyId || !currentUserId) return;

    try {
      await updatePlayerProgress(lobbyId, currentUserId, { progress, wpm });
    } catch (err) {
      console.error('[Lobby] Progress update error:', err);
    }
  }, [currentUserId]);

  // ── leaveLobby ───────────────────────────────────────────────
  /**
   * leaveLobby()
   * Cleans up the watch stream and resets local state.
   */
  const leaveLobby = useCallback(() => {
    if (cleanupWatchRef.current) {
      cleanupWatchRef.current();
      cleanupWatchRef.current = null;
    }
    lobbyIdRef.current = null;
    setLobby(null);
    setStatus('idle');
    setError(null);
    console.log('[Lobby] Left lobby');
  }, []);

  return {
    lobby,
    currentUserId,
    status,
    error,
    joinLobby,
    updateProgress,
    leaveLobby,
  };
}

export default useStitchLobby;
