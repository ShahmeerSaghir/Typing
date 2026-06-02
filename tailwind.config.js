/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Background layers
        'bg-primary': '#0e0e0e',
        'bg-surface': '#1a1a1a',
        'bg-card': '#242424',
        'bg-elevated': '#2e2e2e',

        // Neon accent palette
        neon: {
          yellow: '#e2b714',
          green: '#69db7c',
          red: '#ff5f5f',
          blue: '#4dabf7',
          purple: '#cc5de8',
          cyan: '#3bc9db',
        },

        // Text
        'text-primary': '#d1d0c5',
        'text-muted': '#646669',
        'text-subtle': '#3e3e3e',
      },
      fontFamily: {
        mono: ['"Roboto Mono"', '"Fira Code"', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'caret-blink': 'caret-blink 1.2s ease-in-out infinite',
        'slide-up': 'slide-up 0.3s ease-out',
        'fade-in': 'fade-in 0.4s ease-out',
        'shimmer': 'shimmer 2s infinite linear',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },
      keyframes: {
        'caret-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(226,183,20,0.3)' },
          '50%': { boxShadow: '0 0 24px rgba(226,183,20,0.7)' },
        },
      },
      boxShadow: {
        'neon-yellow': '0 0 20px rgba(226,183,20,0.4)',
        'neon-green': '0 0 20px rgba(105,219,124,0.4)',
        'neon-red': '0 0 20px rgba(255,95,95,0.4)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};
