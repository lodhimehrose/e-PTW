import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-geist-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: ["var(--font-display)", "var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        sma: {
          navy: "#13294B",
          "navy-deep": "#0B1B33",
          "navy-soft": "#1E3A66",
          gold: "#B8963E",
          "gold-light": "#D9BE78",
          section: "#DCE6F3",
          cream: "#FFF2CC",
          grey: "#EEF1F5",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
      },
      boxShadow: {
        sm: "0 1px 2px rgba(11, 27, 51, 0.04), 0 2px 8px -2px rgba(11, 27, 51, 0.06)",
        DEFAULT: "0 1px 3px rgba(11, 27, 51, 0.06), 0 6px 16px -6px rgba(11, 27, 51, 0.10)",
        md: "0 2px 4px rgba(11, 27, 51, 0.05), 0 10px 24px -8px rgba(11, 27, 51, 0.14)",
        lg: "0 4px 8px rgba(11, 27, 51, 0.05), 0 20px 40px -12px rgba(11, 27, 51, 0.20)",
        gold: "0 8px 24px -10px rgba(184, 150, 62, 0.55)",
        navy: "0 8px 20px -8px rgba(19, 41, 75, 0.55)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-down": {
          "0%": { opacity: "0", transform: "translateY(-100%)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "soft-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        rise: "rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        "fade-in": "fade-in 0.4s ease-out both",
        "slide-down": "slide-down 0.35s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        shimmer: "shimmer 8s linear infinite",
        "soft-pulse": "soft-pulse 2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
