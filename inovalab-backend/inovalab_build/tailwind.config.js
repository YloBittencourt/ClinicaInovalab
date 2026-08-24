/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./*.html", "./resultados/*.html", "./resultado/*.html"],
  theme: {
    extend: {
      colors: {
        inova: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          800: '#065f46',
          900: '#064e3b',
        },
        slate: { 50: '#f8fafc', 800: '#1e293b', 900: '#0f172a' }
      },
      fontFamily: {
        manrope: ['Manrope', 'sans-serif'],
      }
    }
  },
  plugins: [],
}
