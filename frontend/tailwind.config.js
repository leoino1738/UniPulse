/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '900px',
      lg: '1180px',
      xl: '1400px',
      '2xl': '1536px',
    },
    extend: {},
  },
  plugins: [],
}
