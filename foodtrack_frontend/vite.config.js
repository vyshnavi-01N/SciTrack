import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    host: true,
    proxy: {
      "/food-items": "http://127.0.0.1:8000",
      "/login": "http://127.0.0.1:8000",
    },
  },
});