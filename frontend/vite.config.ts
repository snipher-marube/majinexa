import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      injectRegister: "script",
      manifest: {
        name: "MajiNexa",
        short_name: "MajiNexa",
        description: "Water infrastructure field register",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#102f4c",
        background_color: "#f3f7fb",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        cacheId: "majinexa",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        globPatterns: [
          "index.html",
          "assets/index-*.js",
          "assets/index-*.css",
          "registerSW.js",
          "majinexa.svg",
        ],
        navigateFallback: null,
        runtimeCaching: [],
      },
    }),
  ],
  server: {
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.BACKEND_PORT ?? "8000"}`,
        changeOrigin: false,
      },
    },
  },
});
