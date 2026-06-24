/** @type {import('tailwindcss').Config} */
function withOpacity(variableName) {
  return ({ opacityValue }) => {
    if (opacityValue !== undefined) {
      return `rgba(var(${variableName}), ${opacityValue})`;
    }
    return `rgb(var(${variableName}))`;
  };
}

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: '#0099ff',
        'primary-hover': '#1188ff',
        accent: '#f97316',
        muted: '#94a3b8',
        success: '#10b981',
        danger: '#ef4444',
        main: withOpacity('--main-bg'),
        surface: withOpacity('--surface-bg'),
        'surface-hover': withOpacity('--surface-hover'),
        'text-primary': withOpacity('--text-primary'),
        'text-secondary': withOpacity('--text-secondary'),
        border: withOpacity('--border-color'),
        zinc: {
          650: '#27272a',
        }
      },
      boxShadow: {
        premium: 'var(--shadow-premium-val)',
      }
    },
  },
  plugins: [],
}
