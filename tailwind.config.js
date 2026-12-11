/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f2f6fa',
          100: '#dce8f3',
          200: '#b9d1e7',
          300: '#87afd3',
          400: '#5489ba',
          500: '#356c9d',
          600: '#275682',
          700: '#21466a',
          800: '#1d3c59',
          900: '#0B2A4A',
          950: '#091d33',
        },
        bemsa: {
          green: '#1F8F5F',
          greenDark: '#16734c',
          greenLight: '#e8f6f0',
          gold: '#C9A84C',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11,42,74,0.06), 0 6px 16px rgba(11,42,74,0.06)',
      },
    },
  },
  plugins: [],
};
