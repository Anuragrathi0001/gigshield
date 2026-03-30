/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1A3C5E',
        accent: '#F5A623',
        bg: '#F8FAFC',
        success: '#22C55E',
        danger: '#EF4444'
      }
    },
  },
  plugins: [],
}
