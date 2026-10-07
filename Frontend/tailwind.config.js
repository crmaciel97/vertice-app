/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Paleta oficial da marca Vértice (ver Brand Book).
      // Dark mode é o padrão do produto — essas cores vivem sobretudo em bg-obsidian/bg-graphite.
      colors: {
        obsidian: '#0B0F14',
        graphite: '#151B23',
        slate: {
          DEFAULT: '#232C38',
          2: '#2C3644',
        },
        offwhite: '#F4F6F8',
        muted: '#8A93A0',
        'performance-green': '#B6F500',
        'electric-cyan': '#44D7FF',
        amber: '#FFB84D',
        danger: '#FF5D62',
      },
      fontFamily: {
        display: ['Sora', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #B6F500, #44D7FF)',
      },
    },
  },
  plugins: [],
}
