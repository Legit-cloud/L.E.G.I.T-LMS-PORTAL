import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#2563EB", hover: "#1D4ED8" },
        teal: { DEFAULT: "#0D9488", 50: "#F0FDFA" },
        n50: "#F8FAFC",
        n100: "#F1F5F9",
        n300: "#CBD5E1",
        n700: "#334155",
        n900: "#0F172A",
        rail: "#1E293B",
        danger: "#EF4444",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      keyframes: {
        confetti: {
          "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(105vh) rotate(720deg)", opacity: "0.9" },
        },
      },
      animation: { confetti: "confetti 3.2s linear forwards" },
    },
  },
  plugins: [],
};
export default config;
