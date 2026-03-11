/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        surface: "#0a0a0a",
        accent: "#FFD700",
        muted: "#999999",
      },
      borderRadius: {
        card: 16,
        "card-lg": 24,
      },
      fontFamily: {
        sans: ["NeueHaasDisplay-Roman"],
        display: ["NeueHaasDisplay-Roman"],
        "neue-bold": ["NeueHaasDisplay-Bold"],
        "neue-medium": ["NeueHaasDisplay-Medium"],
        "neue-light": ["NeueHaasDisplay-Light"],
      },
    },
  },
  plugins: [],
};
