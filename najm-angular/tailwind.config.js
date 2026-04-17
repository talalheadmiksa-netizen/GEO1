/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
      bg: "var(--bg)",
      panel: "var(--panel)",
      brand: "var(--brand)",
      success: "var(--success)",
      warning: "var(--warning)",
      danger: "var(--danger)",
      muted: "var(--muted)",
    }

    },
  },
  plugins: [],
}