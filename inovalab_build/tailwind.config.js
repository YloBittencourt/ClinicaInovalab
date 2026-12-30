/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./*.html", "./resultados/*.html", "./exames.js"],
  theme: {
    extend: {
      colors: {
        inova: {
          50: '#f2f8f4',
          100: '#e0f0e5',
          200: '#bee0c9',
          300: '#8ac79e',
          400: '#58b947',
          500: '#238c4a',
          600: '#0f6a34',
          700: '#0b5528',
          800: '#08401e',
          900: '#062f16',
        },
        rubi: {
          50: '#fdf2f3',
          100: '#fce4e6',
          600: '#c81e2b',
          700: '#a41621',
        },
        surface: {
          bg: '#fafbf9',
          tint: '#f3f6f4',
        },
        ink: {
          900: '#17231d',
          700: '#33443b',
          600: '#4a5b52',
          500: '#64766c',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 10px -2px rgba(6, 47, 22, 0.06), 0 1px 3px 0 rgba(6, 47, 22, 0.04)',
        card: '0 10px 30px -12px rgba(6, 47, 22, 0.10)',
        modal: '0 24px 60px -12px rgba(6, 47, 22, 0.28)',
      }
    }
  },
  plugins: [],
}
