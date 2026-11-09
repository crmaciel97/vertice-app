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
      keyframes: {
        // IMPORTANTE: sem transform no estado final. Um transform diferente de "none"
        // (mesmo translateY(0)) transforma o elemento em "containing block" de
        // descendentes position:fixed — e isso quebrava a tela fixa do Vértice IA
        // (o chat colapsava num filete). margin-top animado dá o mesmo efeito visual de
        // "subir ao aparecer" sem criar containing block.
        'fade-up': {
          '0%': { opacity: '0', marginTop: '8px' },
          '100%': { opacity: '1', marginTop: '0' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out both',
        'fade-in': 'fade-in 0.3s ease-out both',
      },
    },
  },
  plugins: [],
}
