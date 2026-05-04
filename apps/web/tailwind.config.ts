import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Neue Haas Grotesk Text Pro"',
          '"Neue Haas Grotesk"',
          "Helvetica Neue",
          "Helvetica",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      colors: {
        surface: { DEFAULT: "#0a0a0a", elevated: "#141414" },
        accent: { DEFAULT: "#FFD700", muted: "#B8860B" },
        muted: "#999999",
      },
      borderRadius: { card: "16px", "card-lg": "24px" },
    },
  },
  plugins: [],
};

export default config;
