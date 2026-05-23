/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'ops-black': '#050508',
        'ops-red': '#ff2d55',
        'ops-amber': '#ff9500',
        'ops-green': '#30d158',
        'ops-cyan': '#00d4ff',
      },
      fontFamily: {
        sans: ['"Barlow Condensed"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        rajdhani: ['"Rajdhani"', 'sans-serif'],
      },
      keyframes: {
        "double-ping": {
          "0%": { opacity: "0.5", transform: "scale(0.8)" },
          "50%": { opacity: "0", transform: "scale(1.6)" },
          "100%": { opacity: "0", transform: "scale(2)" },
        },
        "pulse-gradient": {
          "0%": { "background-size": "0% 100%" },
          "100%": { "background-size": "150% 100%" },
        },
      },
      animation: {
        "double-ping-1": "double-ping 2s infinite",
        "double-ping-2": "double-ping 2s infinite 0.5s",
        "pulse-gradient": "pulse-gradient 4s infinite alternate",
      },
    },
  },
  plugins: [],
};
