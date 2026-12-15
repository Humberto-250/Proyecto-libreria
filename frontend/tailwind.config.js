/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        olive: '#606C38',
        forest: {
          DEFAULT: '#283618',
          deep: '#1E2912',
          elevated: '#32421F',
        },
        cornsilk: {
          DEFAULT: '#FEFAE0',
          paper: '#FFFDF2',
        },
        caramel: '#DDA15E',
        copper: {
          DEFAULT: '#BC6C25',
          dark: '#A35B1D',
        },
      },
      fontFamily: {
        serif: ['"Lora"', 'Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: [
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
      boxShadow: {
        book: '3px 5px 14px rgba(40, 54, 24, 0.18), -1px 0 2px rgba(40, 54, 24, 0.08)',
        'book-dark': '4px 6px 16px rgba(0, 0, 0, 0.45), -1px 0 2px rgba(221, 161, 94, 0.12)',
        editorial: '0 4px 20px -2px rgba(40, 54, 24, 0.08)',
        'editorial-dark': '0 6px 24px -4px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
