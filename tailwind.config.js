/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'meow': {
          50: '#fef3f2',
          100: '#fee5e2',
          200: '#fecfca',
          300: '#fcaea5',
          400: '#f87f71',
          500: '#ef5844',
          600: '#dc3b26',
          700: '#b92f1c',
          800: '#99291b',
          900: '#7f271d',
        },
      },
    },
  },
  plugins: [],
}
