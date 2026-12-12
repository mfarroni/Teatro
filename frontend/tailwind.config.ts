import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        velvet: {
          50: 'var(--color-velvet-50)',
          100: 'var(--color-velvet-100)',
          600: 'var(--color-velvet-600)',
          700: 'var(--color-velvet-700)',
          800: 'var(--color-velvet-800)',
          900: 'var(--color-velvet-900)',
          950: 'var(--color-velvet-950)',
        },
        gold: {
          300: 'var(--color-gold-300)',
          400: 'var(--color-gold-400)',
          500: 'var(--color-gold-500)',
          600: 'var(--color-gold-600)',
        },
        ivory: {
          50: 'var(--color-ivory-50)',
          100: 'var(--color-ivory-100)',
          200: 'var(--color-ivory-200)',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        stage: '0 20px 50px -15px rgba(24, 6, 12, 0.35)',
      },
    },
  },
  plugins: [],
} satisfies Config;
