/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        // Dark-first: deep black / near-black
        surface: {
          DEFAULT: "#0a0a0a",
          elevated: "#141414",
          overlay: "rgba(20, 20, 20, 0.85)",
        },
        // System accent: yellow/gold
        accent: {
          DEFAULT: "#FFD700",
          muted: "#B8860B",
          red: "#DC2626",
        },
        // Muted grey for body/secondary
        muted: "#999999",
        border: "rgba(255, 255, 255, 0.08)",
      },
      borderRadius: {
        card: "16px",
        "card-lg": "24px",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      fontSize: {
        "hero": ["3.5rem", { lineHeight: "1.1" }],
        "display": ["2.5rem", { lineHeight: "1.2" }],
        "title": ["1.5rem", { lineHeight: "1.3" }],
        "body": ["0.9375rem", { lineHeight: "1.5" }],
        "caption": ["0.8125rem", { lineHeight: "1.4" }],
      },
      backdropBlur: {
        glass: "12px",
        "glass-lg": "24px",
      },
      animation: {
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
      },
    },
  },
  plugins: [],
};
