/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F6F1',
        panel: '#FFFFFF',
        spruce: { DEFAULT: '#1C3A2E', soft: '#2C5443' },
        moss: '#4A7A5C',
        harvest: '#B8742C',
        brick: '#A6432D',
        inkgrey: '#5C645C',
        hairline: '#DDDAD0',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        ledger: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
