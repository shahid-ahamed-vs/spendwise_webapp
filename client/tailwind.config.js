/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        surface: {
          light: '#F7F9FC',
          dark: '#0B1120',
          cardLight: '#FFFFFF',
          cardDark: '#111827',
        },
        sidebar: {
          DEFAULT: '#111827',
        },
        emerald: {
          500: '#10B981',
          600: '#059669',
        },
        brandBlue: {
          500: '#3B82F6',
          600: '#2563EB',
        },
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgba(17, 24, 39, 0.05), 0 1px 2px -1px rgba(17, 24, 39, 0.04)',
        card: '0 4px 16px -2px rgba(17, 24, 39, 0.06), 0 2px 6px -2px rgba(17, 24, 39, 0.03)',
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};

