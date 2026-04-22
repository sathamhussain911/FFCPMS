/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          dark:    '#1a2e0e',
          green:   '#3D7A18',
          logo:    '#5BA829',
          light:   '#EDF7E0',
          muted:   '#6b7c5a',
          border:  '#d4e8c2',
          bg:      '#f7fbf2',
        },
        accent: {
          orange:  '#F5A02A',
          dark:    '#E8820C',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card:  '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
        modal: '0 20px 60px rgba(0,0,0,0.18)',
        nav:   '4px 0 24px rgba(0,0,0,0.12)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
    },
  },
  plugins: [],
}
