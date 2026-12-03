import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// During local development, /api and /health are forwarded to the FastAPI server.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: { chakra: ["@chakra-ui/react", "@emotion/react"], react: ["react", "react-dom", "react-router"] },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8000",
      "/health": "http://localhost:8000",
    },
  },
});
