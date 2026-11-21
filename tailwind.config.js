/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: "#0A0D14",
        background: "#0A0D14",
        "surface-card": "#121622",
        "surface-elevated": "#181E2E",
        "surface-subtle": "#151B28",
        "surface-container": "#121622",
        "surface-container-low": "#0F131D",
        "surface-container-high": "#181D2A",
        "surface-container-highest": "#1F2535",
        "border-custom": "#232B3B",
        "border-clean": "#222A3A",
        "border-light": "#2D374D",
        primary: "#E11D48",
        "primary-container": "#E11D48",
        "primary-hover": "#BE123C",
        "primary-light": "#F43F5E",
        "primary-subtle": "rgba(225, 29, 72, 0.12)",
        text: "#F8FAFC",
        "text-muted": "#94A3B8",
        "text-subtle": "#64748B",
        cricket: {
          dark: '#0A0D14',
          card: '#121622',
          border: '#232B3B',
          surface: '#181E2E',
          accent: '#E11D48',
          accentHover: '#BE123C',
          gold: '#F59E0B',
          goldLight: '#FDE68A',
          red: '#E11D48',
          blue: '#3B82F6',
          emerald: '#10B981'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Outfit', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      }
    },
  },
  plugins: [],
}

