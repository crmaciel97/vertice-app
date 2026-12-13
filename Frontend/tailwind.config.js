/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Tokens definidos como variáveis em styles/index.css (:root). Os nomes antigos
      // continuam valendo para não quebrar páginas; o papel de cada um está ao lado.
      colors: {
        obsidian: 'rgb(var(--c-fundo) / <alpha-value>)', // fundo da página
        graphite: 'rgb(var(--c-superficie) / <alpha-value>)', // cartões e painéis
        slate: {
          DEFAULT: 'rgb(var(--c-linha) / <alpha-value>)', // bordas
          2: 'rgb(var(--c-linha-forte) / <alpha-value>)', // bordas de controle
        },
        offwhite: 'rgb(var(--c-texto) / <alpha-value>)',
        muted: 'rgb(var(--c-texto-2) / <alpha-value>)',
        'performance-green': 'rgb(var(--c-acao) / <alpha-value>)', // ação e progresso
        'electric-cyan': 'rgb(var(--c-dado) / <alpha-value>)', // só dado/gráfico
        amber: 'rgb(var(--c-alerta) / <alpha-value>)', // revisão atrasada
        danger: 'rgb(var(--c-erro) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Sora', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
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
