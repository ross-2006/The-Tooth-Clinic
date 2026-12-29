import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        alabaster: "#FAF8F5",
        travertine: "#F3EEE7",
        porcelain: "#F8FAFC",
        ink: "#0F172A",
        cerulean: {
          DEFAULT: "#0A5C87",
          dark: "#07476B",
          soft: "#EAF2FA",
          border: "#C5DBF0",
        },
        periwinkle: {
          DEFAULT: "#5B7FD6",
          soft: "#EEF3FC",
        },
        oak: {
          DEFAULT: "#B89B78",
          soft: "#F5EFE6",
        },
      },
      fontFamily: {
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 12px 32px -12px rgba(15, 23, 42, 0.08)",
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -16px rgba(15, 23, 42, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
