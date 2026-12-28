/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#fdf9ef',
          100: '#faf0d7',
          200: '#f4deae',
          300: '#ecc77a',
          400: '#e2a745',
          500: '#d48b24',
          600: '#b46f1a',
          700: '#925417',
          800: '#784419',
          900: '#643918',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
