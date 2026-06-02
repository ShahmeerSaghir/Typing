/**
 * TypingTest.jsx — Core typing test screen.
 *
 * Architecture:
 *   - Words rendered as arrays of <span> characters (char-level coloring)
 *   - Hidden <input> captures all keystrokes
 *   - Caret position tracked per character index
 *   - WPM calculated from correctly typed characters ÷ 5 ÷ elapsed minutes
 *   - Tab+Enter resets the test (power-user shortcut)
 *
 * Data flow to Stitch:
 *   Test complete → buildSessionData() → submitTypingScore(sessionData)
 *   → stitchService validates anti-cheat → stores in typing_sessions collection
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import StatsDisplay from './StatsDisplay';
import { generateWordList } from '../data/wordLists';
import { submitTypingScore } from '../services/stitchService';

const WORD_COUNT = 60;

export default function TypingTest({ mode, duration, onTestComplete }) {
  // ── Word and character state ──────────────────────────────────
  const [words, setWords] = useState(() => generateWordList(WORD_COUNT, mode));
  const [wordIndex, setWordIndex] = useState(0);   // current word position
  const [charIndex, setCharIndex] = useState(0);   // current char within word
  const [typedChars, setTypedChars] = useState({}); // {wordIdx: {charIdx: 'correct'|'wrong'|'extra'}}
  const [currentInput, setCurrentInput] = useState('');
  const [completedWords, setCompletedWords] = useState([]); // indices of fully typed words

  // ── Wrong keys tracking (for heatmap) ────────────────────────
  const [wrongKeys, setWrongKeys] = useState([]);
  const keypressIntervals = useRef([]);
  const lastKeypressTime = useRef(null);

  // ── Timer and WPM state ───────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isActive, setIsActive] = useState(false);
  const [testComplete, setTestComplete] = useState(false);
  const [correctChars, setCorrectChars] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errors, setErrors] = useState(0);

  // WPM snapshot history for results chart
  const wpmHistory = useRef([]);
  const startTime = useRef(null);

  // ── Refs ──────────────────────────────────────────────────────
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const timerRef = useRef(null);
  const tabPressedRef = useRef(false);

  // ── Reset on mode/duration change ────────────────────────────
  useEffect(() => {
    resetTest();
  }, [mode, duration]); // eslint-disable-line

  // ── Focus input on mount ──────────────────────────────────────
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ── Timer tick ───────────────────────────────────────────────
  useEffect(() => {
    if (!isActive || testComplete) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          finishTest();
          return 0;
        }

        // Snapshot WPM every second for chart
        const elapsed = (Date.now() - startTime.current) / 60000;
        const snap = elapsed > 0 ? Math.round(correctChars / 5 / elapsed) : 0;
        wpmHistory.current.push(snap);

        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isActive, testComplete, correctChars]); // eslint-disable-line

  // ── Live WPM calculation ─────────────────────────────────────
  useEffect(() => {
    if (!isActive) return;
    const elapsed = (Date.now() - (startTime.current || Date.now())) / 60000;
    if (elapsed > 0) {
      const newWpm = Math.round(correctChars / 5 / elapsed);
      setWpm(Math.max(0, newWpm));
    }
  }, [correctChars, isActive]);

  // ── Accuracy calculation ─────────────────────────────────────
  useEffect(() => {
    if (totalKeystrokes === 0) return;
    const acc = Math.round(((totalKeystrokes - errors) / totalKeystrokes) * 100);
    setAccuracy(Math.max(0, acc));
  }, [totalKeystrokes, errors]);

  // ── Tab+Enter hotkey ─────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        tabPressedRef.current = true;
      }
      if (e.key === 'Enter' && tabPressedRef.current) {
        e.preventDefault();
        resetTest();
      }
    };
    const handleKeyUp = (e) => {
      if (e.key === 'Tab') tabPressedRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // ── Reset test state ─────────────────────────────────────────
  const resetTest = useCallback(() => {
    clearInterval(timerRef.current);
    setWords(generateWordList(WORD_COUNT, mode));
    setWordIndex(0);
    setCharIndex(0);
    setTypedChars({});
    setCurrentInput('');
    setCompletedWords([]);
    setTimeLeft(duration);
    setIsActive(false);
    setTestComplete(false);
    setCorrectChars(0);
    setWpm(0);
    setAccuracy(100);
    setTotalKeystrokes(0);
    setErrors(0);
    setWrongKeys([]);
    wpmHistory.current = [];
    keypressIntervals.current = [];
    lastKeypressTime.current = null;
    startTime.current = null;
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [mode, duration]);

  // ── Handle keystroke ─────────────────────────────────────────
  const handleInput = useCallback((e) => {
    if (testComplete) return;

    const value = e.target.value;
    const key = value.slice(-1);

    // Start timer on first keystroke
    if (!isActive && value.length > 0) {
      setIsActive(true);
      startTime.current = Date.now();
    }

    // Track keypress intervals for anti-cheat
    const now = Date.now();
    if (lastKeypressTime.current) {
      keypressIntervals.current.push(now - lastKeypressTime.current);
    }
    lastKeypressTime.current = now;

    setTotalKeystrokes((t) => t + 1);

    // ── Space key: submit current word ──
    if (key === ' ' || e.nativeEvent.data === null) {
      if (currentInput.trim().length > 0) {
        submitWord();
      }
      return;
    }

    // ── Backspace: handled by default input behavior ──

    // ── Regular character ──
    const word = words[wordIndex];
    if (!word) return;

    const charIdx = currentInput.length;
    const expected = word[charIdx];
    const isCorrect = key === expected;

    setTypedChars((prev) => ({
      ...prev,
      [wordIndex]: {
        ...(prev[wordIndex] || {}),
        [charIdx]: isCorrect ? 'correct' : 'wrong',
      },
    }));

    if (isCorrect) {
      setCorrectChars((c) => c + 1);
    } else {
      setErrors((er) => er + 1);
      if (expected) {
        setWrongKeys((wk) => [...wk, expected]);
      }
    }

    setCurrentInput(value);
    setCharIndex(charIdx + 1);
  }, [testComplete, isActive, currentInput, words, wordIndex]);

  // ── Submit word on spacebar ───────────────────────────────────
  const submitWord = useCallback(() => {
    setCompletedWords((prev) => [...prev, wordIndex]);
    setWordIndex((wi) => wi + 1);
    setCharIndex(0);
    setCurrentInput('');
    // Clear input field
    if (inputRef.current) inputRef.current.value = '';
  }, [wordIndex]);

  // ── Finish test ───────────────────────────────────────────────
  const finishTest = useCallback(async () => {
    if (testComplete) return;
    setTestComplete(true);
    setIsActive(false);
    clearInterval(timerRef.current);

    const elapsed = (Date.now() - startTime.current) / 60000;
    const finalWpm = elapsed > 0 ? Math.round(correctChars / 5 / elapsed) : 0;
    const finalAccuracy = totalKeystrokes > 0
      ? Math.round(((totalKeystrokes - errors) / totalKeystrokes) * 100)
      : 100;

    const sessionData = {
      test_mode: mode,
      wpm: finalWpm,
      raw_wpm: Math.round((totalKeystrokes / 5) / elapsed),
      accuracy: finalAccuracy,
      wrong_keys_array: wrongKeys,
      duration,
      timestamp: new Date().toISOString(),
      keypress_intervals: keypressIntervals.current,
      wpm_history: wpmHistory.current,
    };

    // Submit to Stitch backend
    try {
      await submitTypingScore(sessionData);
    } catch (err) {
      console.error('Score submission failed:', err);
    }

    onTestComplete?.({
      ...sessionData,
      wpm: finalWpm,
      accuracy: finalAccuracy,
    });
  }, [testComplete, correctChars, totalKeystrokes, errors, wrongKeys, mode, duration, onTestComplete]);

  // ── Render words ─────────────────────────────────────────────
  const renderWords = () => {
    return words.slice(0, Math.min(wordIndex + 20, words.length)).map((word, wi) => {
      const isCurrent = wi === wordIndex;
      const isCompleted = completedWords.includes(wi);
      const charStates = typedChars[wi] || {};

      return (
        <span
          key={`${wi}-${word}`}
          id={`word-${wi}`}
          className={`inline-block mr-2 mb-1 font-mono text-xl leading-relaxed select-none ${
            isCurrent ? 'relative' : ''
          }`}
          aria-hidden="true"
        >
          {/* Render each character */}
          {word.split('').map((ch, ci) => {
            let cls = 'char-untyped';
            if (charStates[ci] === 'correct') cls = 'char-correct';
            else if (charStates[ci] === 'wrong') cls = 'char-wrong';

            const isCaretHere = isCurrent && ci === charIndex;

            return (
              <React.Fragment key={ci}>
                {isCaretHere && <span className="typing-caret" aria-hidden="true" />}
                <span className={cls}>{ch}</span>
              </React.Fragment>
            );
          })}

          {/* Caret at end of word */}
          {isCurrent && charIndex === word.length && (
            <span className="typing-caret" aria-hidden="true" />
          )}

          {/* Extra characters typed beyond word length */}
          {isCompleted && currentInput.length > word.length && (
            <span className="char-extra">
              {currentInput.slice(word.length)}
            </span>
          )}
        </span>
      );
    });
  };

  return (
    <div id="typing-test-container" className="w-full max-w-4xl mx-auto">

      {/* ── Live Stats ── */}
      <div className="mb-8">
        <StatsDisplay
          wpm={wpm}
          accuracy={accuracy}
          timeLeft={timeLeft}
          duration={duration}
          isActive={isActive}
          testComplete={testComplete}
        />
      </div>

      {/* ── Word Display Area ── */}
      <div
        ref={containerRef}
        id="word-display"
        className="relative rounded-2xl p-8 mb-4 overflow-hidden"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--bg-elevated)',
          minHeight: '180px',
          maxHeight: '220px',
          overflow: 'hidden',
        }}
        onClick={() => inputRef.current?.focus()}
        aria-label="Typing area"
        role="textbox"
        aria-multiline="true"
        aria-readonly="true"
      >
        {/* Words */}
        <div
          className="font-mono text-xl leading-loose flex flex-wrap"
          style={{ fontFamily: "'Roboto Mono', monospace" }}
        >
          {renderWords()}
        </div>

        {/* Blur overlay when not focused */}
        {!isActive && !testComplete && (
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl"
            style={{ background: 'rgba(14,14,14,0.7)', backdropFilter: 'blur(3px)' }}
          >
            <p className="text-[var(--text-muted)] text-sm font-medium animate-pulse">
              Click here or start typing to begin…
            </p>
          </div>
        )}
      </div>

      {/* ── Hidden input ── */}
      <input
        ref={inputRef}
        id="typing-input"
        type="text"
        onChange={handleInput}
        disabled={testComplete}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck="false"
        aria-label="Type here"
        className="opacity-0 absolute w-0 h-0"
        style={{ position: 'fixed', top: '-9999px' }}
      />

      {/* ── Hotkey hint ── */}
      <div className="flex items-center justify-center gap-2 mt-3">
        <span className="text-xs text-[var(--text-subtle)]">
          press
        </span>
        <kbd
          className="px-2 py-0.5 rounded text-xs font-mono"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          tab
        </kbd>
        <span className="text-xs text-[var(--text-subtle)]">+</span>
        <kbd
          className="px-2 py-0.5 rounded text-xs font-mono"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          enter
        </kbd>
        <span className="text-xs text-[var(--text-subtle)]">to restart</span>
      </div>

    </div>
  );
}
