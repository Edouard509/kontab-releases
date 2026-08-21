/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  darkMode: false,
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefcf3',
          100: '#d6f5e1',
          200: '#aeebc7',
          300: '#78daa7',
          400: '#42c084',
          500: '#22a568',
          600: '#158554',
          700: '#136a46',
          800: '#12543a',
          900: '#0f4531',
          950: '#062719'
        },
        ink: {
          50: '#f5f6f7',
          100: '#e6e8eb',
          200: '#cdd2d8',
          300: '#a6afba',
          400: '#788595',
          500: '#5c6779',
          600: '#495264',
          700: '#3d4451',
          800: '#353a45',
          900: '#2f333c',
          950: '#1c1e24'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        // Tabular/ledger numeric columns need fixed-width digits so amounts align
        // in a grid the way an accountant expects (QB, Excel, every ledger ever).
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'Menlo', 'monospace']
      },
      fontSize: {
        // Dense-UI type scale. QuickBooks Desktop runs body text at ~11-12px;
        // web-app defaults (14-16px) are the single biggest reason cloned UIs
        // read as "spacious web app" instead of "dense desktop tool."
        '2xs': ['0.6875rem', { lineHeight: '0.9375rem' }], // 11px - grid cells, status bar
        xs: ['0.75rem', { lineHeight: '1rem' }] // 12px - labels, menu bar
      },
      borderRadius: {
        // Global guardrail, not just a default: this remaps rounded-* utilities
        // app-wide so a component that still says `rounded-lg` out of habit
        // renders sharp instead of silently reintroducing the soft-card look.
        none: '0px',
        sm: '2px',
        DEFAULT: '2px',
        md: '2px',
        lg: '2px',
        xl: '3px',
        '2xl': '3px',
        full: '9999px' // reserved for status dots / pill badges only
      }
    }
  },
  plugins: []
}
