/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'wps-dark': '#13161f',
        'wps-card': '#1e222e',
        'wps-input': '#262b3a',
        'wps-blue': '#3b82f6',
      },
    },
  },
  plugins: [],
}

