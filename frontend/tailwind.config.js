/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B1D26",
          soft: "#122D3A",
          muted: "#1B3A47",
        },
        pine: {
          DEFAULT: "#0E5A54",
          light: "#17827A",
          deep: "#0A4641",
        },
        sand: {
          DEFAULT: "#F7F2E8",
          deep: "#EDE3D1",
        },
        amber: {
          DEFAULT: "#E9A23B",
          soft: "#F3C57E",
        },
        cloud: "#F4F7F6",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 18px 40px -24px rgba(11, 29, 38, 0.35)",
        lift: "0 26px 60px -30px rgba(11, 29, 38, 0.45)",
        ring: "0 0 0 1px rgba(11, 29, 38, 0.06)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      backgroundImage: {
        "grain":
          "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
