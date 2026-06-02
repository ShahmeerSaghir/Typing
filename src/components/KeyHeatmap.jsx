/**
 * KeyHeatmap.jsx — Interactive keyboard heatmap.
 * Colors each key by error frequency from wrong_keys_array.
 * Hot keys glow red; clean keys stay neutral.
 */
import React, { useMemo } from 'react';

// Full keyboard layout rows
const ROWS = [
  ['`','1','2','3','4','5','6','7','8','9','0','-','='],
  ['q','w','e','r','t','y','u','i','o','p','[',']','\\'],
  ['a','s','d','f','g','h','j','k','l',';',"'"],
  ['z','x','c','v','b','n','m',',','.','/'],
];

const ROW_OFFSETS = [0, 20, 30, 50]; // px left offset for stagger effect

export default function KeyHeatmap({ wrongKeys = [] }) {
  // Count occurrences of each wrong key
  const errorCounts = useMemo(() => {
    return wrongKeys.reduce((acc, key) => {
      const k = key.toLowerCase();
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});
  }, [wrongKeys]);

  const maxErrors = useMemo(
    () => Math.max(1, ...Object.values(errorCounts)),
    [errorCounts]
  );

  // Interpolate color from neutral → red based on error frequency
  const getKeyColor = (key) => {
    const count = errorCounts[key.toLowerCase()] || 0;
    if (count === 0) return { bg: 'var(--bg-elevated)', text: 'var(--text-muted)', glow: 'none' };

    const ratio = count / maxErrors;
    if (ratio < 0.33) return {
      bg: 'rgba(226,183,20,0.2)',
      text: 'var(--neon-yellow)',
      glow: '0 0 8px rgba(226,183,20,0.3)',
      border: '1px solid rgba(226,183,20,0.4)',
    };
    if (ratio < 0.66) return {
      bg: 'rgba(255,130,50,0.25)',
      text: '#ff8232',
      glow: '0 0 10px rgba(255,130,50,0.4)',
      border: '1px solid rgba(255,130,50,0.4)',
    };
    return {
      bg: 'rgba(255,95,95,0.3)',
      text: 'var(--neon-red)',
      glow: '0 0 14px rgba(255,95,95,0.5)',
      border: '1px solid rgba(255,95,95,0.5)',
    };
  };

  const totalErrors = wrongKeys.length;

  return (
    <div id="key-heatmap" className="w-full">
      {/* Legend */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Key Heatmap
        </h3>
        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded" style={{ background: 'var(--bg-elevated)' }} />
            Clean
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded" style={{ background: 'rgba(226,183,20,0.3)' }} />
            Some
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded" style={{ background: 'rgba(255,95,95,0.4)' }} />
            Errors
          </span>
        </div>
      </div>

      {/* Keyboard */}
      <div
        className="rounded-xl p-4 select-none overflow-x-auto"
        style={{ background: 'var(--bg-primary)', border: '1px solid var(--bg-elevated)' }}
        aria-label="Keyboard heatmap showing error frequency per key"
      >
        {ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="flex gap-1 mb-1"
            style={{ paddingLeft: `${ROW_OFFSETS[rowIdx]}px` }}
          >
            {row.map((key) => {
              const style = getKeyColor(key);
              const count = errorCounts[key.toLowerCase()] || 0;

              return (
                <div
                  key={key}
                  id={`key-${key.replace(/[^a-z0-9]/g, 'sp')}`}
                  title={count > 0 ? `${key}: ${count} error${count !== 1 ? 's' : ''}` : key}
                  className="key-base w-9 h-9 text-xs transition-all duration-300 cursor-default"
                  style={{
                    background: style.bg,
                    color: style.text,
                    boxShadow: style.glow,
                    border: style.border || '1px solid rgba(255,255,255,0.06)',
                  }}
                  aria-label={`${key}: ${count} errors`}
                >
                  {key}
                </div>
              );
            })}
          </div>
        ))}

        {/* Spacebar */}
        <div className="flex mt-1" style={{ paddingLeft: '100px' }}>
          <div
            className="key-base h-9 flex-1 max-w-xs text-xs"
            style={{
              background: 'var(--bg-elevated)',
              color: 'var(--text-muted)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            space
          </div>
        </div>
      </div>

      {/* Summary */}
      {totalErrors > 0 && (
        <div className="mt-3 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
          {totalErrors} total keystroke error{totalErrors !== 1 ? 's' : ''} · Most missed:{' '}
          <span style={{ color: 'var(--neon-red)' }}>
            {Object.entries(errorCounts)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([k]) => `"${k}"`)
              .join(', ')}
          </span>
        </div>
      )}
      {totalErrors === 0 && (
        <p className="mt-3 text-xs text-center" style={{ color: 'var(--neon-green)' }}>
          ✨ Perfect run — no key errors!
        </p>
      )}
    </div>
  );
}
