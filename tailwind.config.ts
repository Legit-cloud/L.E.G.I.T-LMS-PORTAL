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
        tint: { blue: "#EFF6FF", teal: "#F0FDFA", amber: "#FFFBEB", rose: "#FFF1F2", violet: "#F5F3FF" },
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      keyframes: {
        confetti: {
          "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(105vh) rotate(720deg)", opacity: "0.9" },
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,.04), 0 10px 30px -12px rgba(15,23,42,.14)",
        lift: "0 2px 4px rgba(15,23,42,.05), 0 18px 40px -14px rgba(37,99,235,.28)",
      },
      animation: { confetti: "confetti 3.2s linear forwards" },
    },
  },
  plugins: [],
};
export default config;
