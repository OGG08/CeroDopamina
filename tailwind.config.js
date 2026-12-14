export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090B',
        panel: '#141418',
        crimson: '#E11D48',
        neonred: '#FF2A54',
      },
      fontFamily: {
        display: ['"Bangers"', '"Anton"', 'Impact', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        neon: '0 0 18px rgba(225, 29, 72, 0.35), inset 0 0 12px rgba(255, 42, 84, 0.08)',
        'neon-strong': '0 0 28px rgba(255, 42, 84, 0.55), 0 0 8px rgba(225, 29, 72, 0.8)',
      },
    },
  },
  plugins: [],
};
