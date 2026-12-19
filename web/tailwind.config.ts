import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dce8ff",
          200: "#b9d1ff",
          300: "#8bb0ff",
          400: "#5c8bff",
          500: "#3466f6",
          600: "#2554e6",
          700: "#1f45c4",
          800: "#1c3893",
          900: "#152962",
        },
        ink: {
          900: "#0f1b3d",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "Segoe UI",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15, 27, 61, 0.04), 0 1px 3px 0 rgba(15, 27, 61, 0.06)",
        popover: "0 10px 30px -5px rgba(15, 27, 61, 0.18)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      spacing: {
        "26": "6.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
