/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        navy: {
          50: '#f2f6f9',
          100: '#e4ecf2',
          200: '#c4d6e2',
          300: '#9ab8cc',
          400: '#6794b1',
          500: '#477897',
          600: '#35607c',
          700: '#2c4e65',
          800: '#283f52',
          900: '#0b1f33',
          950: '#071523',
        },
        pine: {
          50: '#ecfdf6',
          100: '#d1fae9',
          200: '#a7f3d6',
          300: '#6ee7bf',
          400: '#34d3a4',
          500: '#10b989',
          600: '#059670',
          700: '#04785c',
          800: '#065f4a',
          900: '#064e3e',
        },
        mint: '#e8f7f1',
        sand: '#f6f8f7',
        gold: '#e5b45b',
        coral: '#e46b5d',
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['Cairo', 'Tahoma', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,31,51,.04), 0 10px 30px -18px rgba(11,31,51,.22)',
        float: '0 24px 60px -24px rgba(11,31,51,.35)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .45s ease-out both',
        'scale-in': 'scale-in .2s ease-out both',
      },
    },
  },
  plugins: [],
}
