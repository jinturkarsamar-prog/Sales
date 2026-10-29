/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        samar: {
          purple: {
            DEFAULT: "#2d2482",
            dark: "#1e185c",
            light: "#3f33ab",
            soft: "#edeafb",
          },
          pink: {
            DEFAULT: "#eb1d7b",
            dark: "#c21464",
            light: "#f962a7",
            soft: "#fde8f2",
          },
          yellow: {
            DEFAULT: "#ffd200",
            hover: "#eab308",
            light: "#fef9c3",
          },
        },
      },
    },
  },
  plugins: [],
};
