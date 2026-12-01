/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/client/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
      colors: {
        marine: { 50: '#f2f5fa', 100: '#e3e9f3', 200: '#c4d1e6', 300: '#97afd2', 400: '#6386b8', 500: '#3f659e', 600: '#2d4f84', 700: '#24406c', 800: '#1a2f52', 900: '#0f1f3a', 950: '#0a1528' },
        accent: { 50: '#fdf2f3', 100: '#fbe3e6', 500: '#d42a3f', 600: '#c01e33', 700: '#a0182a' },
      },
      boxShadow: { carte: '0 1px 2px rgba(15,31,58,.04), 0 1px 3px rgba(15,31,58,.06)', flottant: '0 8px 24px rgba(15,31,58,.12)' },
      keyframes: {
        apparition: { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'none' } },
        glisse: { from: { opacity: '0', transform: 'translateX(16px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { apparition: 'apparition .18s ease-out', glisse: 'glisse .2s ease-out' },
    },
  },
  plugins: [],
}
