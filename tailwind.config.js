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
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
