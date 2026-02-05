import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import apiPlugin from "./vite-plugin-api";

export default defineConfig({
  plugins: [apiPlugin(), react()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./client"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },

  server: {
    port: 5173,
    middlewareMode: false,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
