import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#059669",
        secondary: "#10B981",
        accent: "#F59E0B",
        gold: "#D4AF37",
      },
    },
  },
  plugins: [],
};

export default config;
