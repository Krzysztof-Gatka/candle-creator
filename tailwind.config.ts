import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        amber: {
          '50':  '#faf7f4',
          '100': '#f2ebe2',
          '200': '#e4d4c3',
          '300': '#ccb49a',
          '400': '#b29476',
          '500': '#9d7f65',
          '600': '#7d6350',
          '700': '#634e3e',
          '800': '#4e3c30',
        },
        gray: {
          '50':  '#f5f6f6',
          '100': '#e8eaea',
          '200': '#d1d6d7',
          '300': '#a8b0b2',
          '400': '#7a8588',
          '500': '#576063',
          '600': '#3f474a',
          '700': '#2f3638',
          '800': '#282d2f',
          '900': '#242829',
        },
      },
    },
  },
  plugins: [],
};
export default config;
