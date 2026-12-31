import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          DEFAULT: '#0F172A',
          secondary: '#475569',
          muted: '#64748B',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          canvas: '#F7F8FA',
          subtle: '#F1F5F9',
          code: '#0B1220',
        },
        brand: {
          DEFAULT: '#0F766E',
          hover: '#0D645E',
          light: '#F0FDFA',
          border: '#99F6E4',
        },
      },
      boxShadow: {
        hairline: '0 1px 2px rgba(15, 23, 42, 0.04)',
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        elevated: '0 12px 32px -12px rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [typography],
};
