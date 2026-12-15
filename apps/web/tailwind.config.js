/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cq: {
          web: '#1b5e3f',
          ia: '#2563eb',
          agents: '#7c3aed',
          cicd: '#ea580c',
          cloud: '#0891b2',
          crypto: '#ca8a04',
          autres: '#9f1239',
          dark: '#0f172a',
          panel: '#1e293b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
