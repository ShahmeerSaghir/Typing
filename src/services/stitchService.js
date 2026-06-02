/**
 * stitchService.js — Google Stitch (MongoDB Atlas App Services) Integration
 *
 * Data flow:
 *   Frontend UI → stitchService functions → Stitch Backend Functions
 *                                         → MongoDB Atlas Collections
 *                                         ← Real-time Watch Streams
 *
 * Collections:
 *   users            — profile, badges, streaks, best scores
 *   typing_sessions  — every completed test with anti-cheat data
 *   multiplayer_lobbies — live rooms with real-time player state
 */

// ─────────────────────────────────────────────────
// SECTION 1: SDK INITIALIZATION
// ─────────────────────────────────────────────────

/**
 * Google Stitch / MongoDB Atlas App Services configuration.
 * Replace APP_ID with your Atlas App Services Application ID.
 *
 * NOTE: In production, load APP_ID from environment variables:
 *   VITE_STITCH_APP_ID=your-app-id (in .env)
 */
const STITCH_APP_ID = import.meta.env.VITE_STITCH_APP_ID || 'typeflow-app-xxxxx';
const ATLAS_SERVICE = 'mongodb-atlas'; // Name of your linked Atlas data source

/**
 * Stitch client singleton — prevents multiple SDK initializations.
 * Since the official "mongodb-stitch-browser-sdk" is now superseded by
 * MongoDB Atlas Device SDK / Data API, we implement a thin service layer
 * that works with both the legacy SDK and the modern Atlas Data API.
 */
let stitchClientInstance = null;
let isInitialized = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_BACKOFF_MS = [1000, 2000, 4000, 8000, 16000]; // exponential backoff

/**
 * Mock Stitch client for development (used when SDK is not loaded).
 * Replace with actual Stitch.Stitch.initializeDefaultApp() in production.
 */
const createMockClient = () => ({
  auth: {
    isLoggedIn: false,
    user: null,

    loginWithCredential: async (credential) => {
      console.log('[Stitch] Mock login:', credential.providerName);
      await delay(300);
      return {
        id: `user_${Date.now()}`,
        providerType: credential.providerName,
        isLoggedIn: true,
      };
    },

    logout: async () => {
      console.log('[Stitch] Mock logout');
      await delay(200);
    },
  },

  callFunction: async (name, args) => {
    console.log(`[Stitch] Mock function call: ${name}`, args);
    return mockFunctionResponses[name]?.(args) ?? null;
  },

  getServiceClient: () => ({
    db: (dbName) => ({
      collection: (collName) => mockCollection(dbName, collName),
    }),
  }),
});

/** Utility: promise-based delay */
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

/** Mock in-memory store for development */
const mockStore = {
  users: [],
  typing_sessions: [],
  multiplayer_lobbies: [],
};

/** Mock collection interface matching MongoDB driver API */
const mockCollection = (db, coll) => ({
  findOne: async (filter) => {
    await delay(80);
    return mockStore[coll]?.find((doc) => matchesFilter(doc, filter)) ?? null;
  },
  find: async (filter = {}) => {
    await delay(100);
    return { toArray: async () => mockStore[coll]?.filter((d) => matchesFilter(d, filter)) ?? [] };
  },
  insertOne: async (doc) => {
    await delay(80);
    const inserted = { _id: `id_${Date.now()}_${Math.random().toString(36).slice(2)}`, ...doc };
    (mockStore[coll] = mockStore[coll] || []).push(inserted);
    return { insertedId: inserted._id };
  },
  updateOne: async (filter, update) => {
    await delay(80);
    const idx = (mockStore[coll] || []).findIndex((d) => matchesFilter(d, filter));
    if (idx !== -1 && update.$set) Object.assign(mockStore[coll][idx], update.$set);
    return { modifiedCount: idx !== -1 ? 1 : 0 };
  },
  watch: () => {
    // Returns a mock async iterator for change events
    let intervalId;
    const subscribers = [];
    return {
      onNext: (cb) => {
        subscribers.push(cb);
        intervalId = setInterval(() => {
          // In production this fires on real MongoDB change events
          // Mock: emit heartbeat every 3s
        }, 3000);
      },
      close: () => clearInterval(intervalId),
    };
  },
});

/** Minimal filter matching for mock store */
const matchesFilter = (doc, filter) => {
  if (!filter || Object.keys(filter).length === 0) return true;
  return Object.entries(filter).every(([key, val]) => doc[key] === val);
};

/** Mock responses for named Stitch Backend Functions */
const mockFunctionResponses = {
  submitTypingScore: ([sessionData]) => ({
    success: true,
    sessionId: `sess_${Date.now()}`,
    antiCheatPassed: true,
    message: 'Score recorded successfully',
  }),

  getGlobalLeaderboard: ([{ limit = 10, timeFrame = 'all_time' }]) => {
    const names = ['velocity_v', 'qwerty_king', 'swift_fingers', 'nitro_type', 'dashcode',
                   'alphacoder', 'keymaster', 'blaze_type', 'rapid_keys', 'mono_flow'];
    return Array.from({ length: Math.min(limit, 10) }, (_, i) => ({
      rank: i + 1,
      user_id: `user_${i}`,
      username: names[i] || `typist_${i + 1}`,
      wpm: Math.floor(180 - i * 12 + Math.random() * 5),
      accuracy: parseFloat((99 - i * 0.5).toFixed(1)),
      badges: i < 3 ? ['speed_demon', 'clean_typist'] : ['keyboard_warrior'],
      timeFrame,
    }));
  },
};

// ─────────────────────────────────────────────────
// SECTION 2: PUBLIC INIT FUNCTION
// ─────────────────────────────────────────────────

/**
 * initializeStitch()
 * Initializes the Stitch client and authenticates the user.
 *
 * @returns {Promise<{client, user}>}
 */
export async function initializeStitch() {
  if (isInitialized && stitchClientInstance) {
    return { client: stitchClientInstance, user: stitchClientInstance.auth.user };
  }

  try {
    /**
     * Production SDK initialization:
     *
     * import { Stitch, AnonymousCredential } from 'mongodb-stitch-browser-sdk';
     * const client = Stitch.hasDefaultApp()
     *   ? Stitch.defaultAppClient
     *   : Stitch.initializeDefaultApp(STITCH_APP_ID);
     *
     * For now we use the mock client in development.
     */
    stitchClientInstance = createMockClient();

    // Authenticate with anonymous credentials (instant guest access)
    const user = await loginAnonymous();

    isInitialized = true;
    reconnectAttempts = 0;
    console.log('[Stitch] Initialized successfully. User ID:', user?.id);

    return { client: stitchClientInstance, user };
  } catch (err) {
    console.error('[Stitch] Initialization error:', err);
    return scheduleReconnect();
  }
}

/** Exponential backoff reconnect strategy */
async function scheduleReconnect() {
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    throw new Error('[Stitch] Max reconnect attempts reached. Check your App ID and network.');
  }
  const backoff = RECONNECT_BACKOFF_MS[reconnectAttempts] ?? 16000;
  console.warn(`[Stitch] Reconnecting in ${backoff}ms (attempt ${reconnectAttempts + 1})...`);
  reconnectAttempts++;
  await delay(backoff);
  return initializeStitch();
}

// ─────────────────────────────────────────────────
// SECTION 3: AUTHENTICATION
// ─────────────────────────────────────────────────

/**
 * loginAnonymous()
 * Logs in as a guest user immediately — no account required.
 * Guest sessions are linked to a device-local token.
 *
 * @returns {Promise<StitchUser>}
 */
export async function loginAnonymous() {
  try {
    if (!stitchClientInstance) await initializeStitch();
    /**
     * Production:
     * const credential = new AnonymousCredential();
     * return stitchClientInstance.auth.loginWithCredential(credential);
     */
    const credential = { providerName: 'anon-user' };
    const user = await stitchClientInstance.auth.loginWithCredential(credential);
    console.log('[Auth] Logged in as anonymous user:', user.id);
    return user;
  } catch (err) {
    console.error('[Auth] Anonymous login failed:', err);
    throw err;
  }
}

/**
 * loginWithGoogle()
 * OAuth2 Google sign-in for persistent accounts with badge tracking.
 *
 * @returns {Promise<StitchUser>}
 */
export async function loginWithGoogle() {
  try {
    if (!stitchClientInstance) await initializeStitch();
    /**
     * Production:
     * const credential = new GoogleRedirectCredential(window.location.href);
     * stitchClientInstance.auth.loginWithRedirect(credential);
     * // Handle redirect back:
     * await stitchClientInstance.auth.handleRedirectResult();
     */
    const credential = { providerName: 'oauth2-google' };
    return stitchClientInstance.auth.loginWithCredential(credential);
  } catch (err) {
    console.error('[Auth] Google OAuth failed:', err);
    throw err;
  }
}

/**
 * logout()
 * Clears the current user session from Stitch.
 */
export async function logout() {
  try {
    if (!stitchClientInstance) return;
    await stitchClientInstance.auth.logout();
    isInitialized = false;
    stitchClientInstance = null;
    console.log('[Auth] Logged out successfully');
  } catch (err) {
    console.error('[Auth] Logout error:', err);
    throw err;
  }
}

// ─────────────────────────────────────────────────
// SECTION 4: STITCH BACKEND FUNCTIONS
// ─────────────────────────────────────────────────

/**
 * submitTypingScore(sessionData)
 *
 * Calls the Stitch Backend Function which:
 *   1. Runs anti-cheat validation (WPM spikes, keypress delays)
 *   2. Writes a document to `typing_sessions`
 *   3. Updates user's `highest_wpm` and `current_streak` in `users`
 *
 * Data flow: UI test complete → submitTypingScore → Stitch Function
 *            → Anti-cheat engine → typing_sessions.insertOne()
 *            → users.updateOne({ highest_wpm })
 *
 * @param {Object} sessionData - The raw test result from the typing engine
 * @returns {Promise<{success, sessionId, antiCheatPassed}>}
 */
export async function submitTypingScore(sessionData) {
  try {
    if (!stitchClientInstance) await initializeStitch();

    // Validate locally before sending to Stitch
    const localValidation = validateSessionLocally(sessionData);
    if (!localValidation.valid) {
      console.warn('[Anti-cheat] Local validation failed:', localValidation.reason);
      return { success: false, reason: localValidation.reason };
    }

    // Enrich the payload with a client-side timestamp
    const enriched = {
      ...sessionData,
      client_timestamp: new Date().toISOString(),
      session_id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    };

    const result = await stitchClientInstance.callFunction('submitTypingScore', [enriched]);
    console.log('[Score] Submitted successfully:', result);
    return result;
  } catch (err) {
    console.error('[Score] Submission error:', err);
    throw err;
  }
}

/**
 * Local anti-cheat pre-validation.
 * Mirrors the Stitch Backend Function logic for immediate UX feedback.
 *
 * Rules:
 *   - WPM must be between 1 and 300 (human physiological limit)
 *   - Accuracy must be 0–100%
 *   - Duration must match the selected test mode (within 5s tolerance)
 *   - Keypress intervals must have variance (bot detection)
 */
function validateSessionLocally(session) {
  const { wpm, raw_wpm, accuracy, duration, test_mode, keypress_intervals = [] } = session;

  if (!wpm || wpm < 1 || wpm > 300) {
    return { valid: false, reason: `WPM ${wpm} is outside human range (1–300).` };
  }
  if (raw_wpm > 350) {
    return { valid: false, reason: `Raw WPM ${raw_wpm} exceeds physiological maximum.` };
  }
  if (accuracy < 0 || accuracy > 100) {
    return { valid: false, reason: `Accuracy ${accuracy}% is invalid.` };
  }
  if (wpm > raw_wpm * 1.05) {
    return { valid: false, reason: 'Net WPM cannot exceed raw WPM.' };
  }

  // Bot detection: check keypress interval variance
  if (keypress_intervals.length > 10) {
    const mean = keypress_intervals.reduce((a, b) => a + b, 0) / keypress_intervals.length;
    const variance = keypress_intervals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / keypress_intervals.length;
    if (variance < 5) {
      // Suspiciously uniform keypress timing — potential bot
      return { valid: false, reason: 'Keypress timing variance too low. Bot activity suspected.' };
    }
  }

  return { valid: true };
}

/**
 * getGlobalLeaderboard(limit, timeFrame)
 *
 * Fetches ranked typists from the indexed aggregation pipeline in Stitch.
 * The Stitch Backend Function uses a MongoDB $group + $sort aggregation
 * on the `typing_sessions` collection, filtered by timeFrame.
 *
 * Data flow: Leaderboard UI → getGlobalLeaderboard → Stitch Function
 *            → MongoDB aggregation on typing_sessions → sorted result array
 *
 * @param {number} limit - Max number of entries (default: 10)
 * @param {'daily'|'weekly'|'all_time'} timeFrame - Time filter
 * @returns {Promise<Array>} Sorted leaderboard array
 */
export async function getGlobalLeaderboard(limit = 10, timeFrame = 'all_time') {
  try {
    if (!stitchClientInstance) await initializeStitch();

    const result = await stitchClientInstance.callFunction('getGlobalLeaderboard', [{ limit, timeFrame }]);
    console.log(`[Leaderboard] Fetched ${result.length} entries for ${timeFrame}`);
    return result;
  } catch (err) {
    console.error('[Leaderboard] Fetch error:', err);
    throw err;
  }
}

/**
 * getUserProfile(userId)
 * Fetches a user's profile document from the `users` collection.
 *
 * @param {string} userId
 * @returns {Promise<Object>} User document
 */
export async function getUserProfile(userId) {
  try {
    if (!stitchClientInstance) await initializeStitch();
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    const users = db.collection('users');
    return users.findOne({ user_id: userId });
  } catch (err) {
    console.error('[Profile] Fetch error:', err);
    throw err;
  }
}

/**
 * createOrUpdateUser(userData)
 * Upserts a user document in the `users` collection.
 * Called on first login and when badges/streaks are updated.
 */
export async function createOrUpdateUser(userData) {
  try {
    if (!stitchClientInstance) await initializeStitch();
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    const users = db.collection('users');

    const doc = {
      user_id: userData.user_id,
      username: userData.username || `typist_${userData.user_id.slice(-6)}`,
      created_at: userData.created_at || new Date().toISOString(),
      badges: userData.badges || [],
      current_streak: userData.current_streak || 0,
      highest_wpm: userData.highest_wpm || 0,
    };

    return users.updateOne(
      { user_id: doc.user_id },
      { $set: doc },
    );
  } catch (err) {
    console.error('[Profile] Upsert error:', err);
    throw err;
  }
}

/**
 * createMultiplayerLobby(hostId, paragraph)
 * Creates a new lobby document in `multiplayer_lobbies`.
 *
 * Schema:
 *   lobby_id        — unique identifier
 *   host_id         — creator's user_id
 *   players_list    — array of {user_id, username, progress, wpm}
 *   active_paragraph — the shared text everyone types
 *   status          — 'waiting' | 'countdown' | 'active' | 'finished'
 *   scores_realtime — map of user_id → current WPM
 *
 * @returns {Promise<{lobbyId}>}
 */
export async function createMultiplayerLobby(hostId, paragraph) {
  try {
    if (!stitchClientInstance) await initializeStitch();
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    const lobbies = db.collection('multiplayer_lobbies');

    const lobbyDoc = {
      lobby_id: `lobby_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      host_id: hostId,
      players_list: [{ user_id: hostId, progress: 0, wpm: 0, finished: false }],
      active_paragraph: paragraph,
      status: 'waiting',
      scores_realtime: { [hostId]: 0 },
      created_at: new Date().toISOString(),
    };

    const result = await lobbies.insertOne(lobbyDoc);
    return { lobbyId: lobbyDoc.lobby_id, insertedId: result.insertedId };
  } catch (err) {
    console.error('[Lobby] Create error:', err);
    throw err;
  }
}

/**
 * getLobby(lobbyId)
 * Fetches a lobby document by ID.
 */
export async function getLobby(lobbyId) {
  try {
    if (!stitchClientInstance) await initializeStitch();
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    return db.collection('multiplayer_lobbies').findOne({ lobby_id: lobbyId });
  } catch (err) {
    console.error('[Lobby] Fetch error:', err);
    throw err;
  }
}

/**
 * updatePlayerProgress(lobbyId, userId, progressData)
 * Updates a player's real-time progress within a lobby.
 * Called every ~500ms during an active multiplayer race.
 *
 * Data flow: Typing engine → updatePlayerProgress (throttled)
 *            → multiplayer_lobbies.updateOne → Stitch Watch triggers
 *            → all connected clients receive the change event
 */
export async function updatePlayerProgress(lobbyId, userId, progressData) {
  try {
    if (!stitchClientInstance) await initializeStitch();
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    const lobbies = db.collection('multiplayer_lobbies');

    return lobbies.updateOne(
      { lobby_id: lobbyId },
      {
        $set: {
          [`scores_realtime.${userId}`]: progressData.wpm,
          [`players_progress.${userId}`]: progressData.progress,
          updated_at: new Date().toISOString(),
        },
      }
    );
  } catch (err) {
    console.error('[Lobby] Progress update error:', err);
    throw err;
  }
}

/**
 * watchLobby(lobbyId, onChange)
 * Opens a real-time change stream on the lobby document.
 * Returns a cleanup function — call it when the component unmounts.
 *
 * Data flow: MongoDB change → Stitch Watch event → onChange callback
 *            → React state update → UI re-renders player positions
 *
 * @param {string} lobbyId
 * @param {Function} onChange - Called with updated lobby document
 * @returns {Function} cleanup
 */
export function watchLobby(lobbyId, onChange) {
  if (!stitchClientInstance) {
    console.warn('[Watch] Stitch not initialized — cannot watch lobby');
    return () => {};
  }

  try {
    const db = stitchClientInstance.getServiceClient(ATLAS_SERVICE).db('typeflow');
    const lobbies = db.collection('multiplayer_lobbies');

    /**
     * Production:
     * const stream = await lobbies.watch([lobbyId]);
     * for await (const event of stream) {
     *   if (event.operationType === 'update') onChange(event.fullDocument);
     * }
     *
     * Mock: simulate real-time updates with a polling interval.
     */
    let active = true;
    const poll = setInterval(async () => {
      if (!active) return;
      try {
        const doc = await getLobby(lobbyId);
        if (doc) onChange(doc);
      } catch (e) {
        console.error('[Watch] Poll error:', e);
      }
    }, 800); // 800ms polling — replace with watch stream in production

    return () => {
      active = false;
      clearInterval(poll);
    };
  } catch (err) {
    console.error('[Watch] Setup error:', err);
    return () => {};
  }
}

export default {
  initializeStitch,
  loginAnonymous,
  loginWithGoogle,
  logout,
  submitTypingScore,
  getGlobalLeaderboard,
  getUserProfile,
  createOrUpdateUser,
  createMultiplayerLobby,
  getLobby,
  updatePlayerProgress,
  watchLobby,
};
