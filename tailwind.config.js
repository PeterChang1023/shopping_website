/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rose: { brand: '#9E475B', hover: '#85384A', soft: '#FDF2F4' },
        page: '#F7F4F5',
        card: '#FAFAFA',
        ink: { 1: '#1F2937', 2: '#6B7280', 3: '#9CA3AF' },
      },
      fontFamily: {
        sans: ['"PingFang TC"', '"Noto Sans TC"', '"Microsoft JhengHei"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
