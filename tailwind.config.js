/** @type {import('tailwindcss').Config} */
// UNO Q Studio design tokens — Author: Amal Babu
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary
        electric: '#2f6bff',
        cyan: '#22d3ee',
        // Secondary
        purple: '#8b5cf6',
        indigo: '#6366f1',
        // Accent
        neon: '#34f5a0',
        orange: '#ff9f45',
        alert: '#ff4d5e',
        // Surfaces
        void: '#05070d',
        panel: 'rgba(255,255,255,0.04)',
        stroke: 'rgba(255,255,255,0.09)',
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Display', 'Poppins', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 40px -12px rgba(0,0,0,0.7)',
        glow: '0 0 24px -4px rgba(47,107,255,0.55)',
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseGlow: {
          '0%,100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
        pulseGlow: 'pulseGlow 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
