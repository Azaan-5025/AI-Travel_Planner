import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server stays on loopback. When the FastAPI + LangChain backend exists,
// it can be proxied here under /api so the frontend needs no CORS changes.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
