/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070B14',
          900: '#0D1424',
          850: '#111B2E',
        },
        accent: {
          blue: '#3B82F6',
          cyan: '#22D3EE',
          orange: '#FB923C',
        },
        status: {
          critical: '#EF4444',
          high: '#F97316',
          medium: '#FACC15',
          low: '#22C55E',
          completed: '#10B981',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
