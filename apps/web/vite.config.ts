import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // Adds crossorigin="use-credentials" to <link rel="manifest">: without it the
      // manifest is fetched without Basic auth credentials and installation fails.
      useCredentials: true,
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'logo.svg'],
      manifest: {
        name: 'Vinono',
        short_name: 'Vinono',
        description: 'Ma cave à vin',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        theme_color: '#6b1f2e',
        background_color: '#faf6ef',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The API must always reach the server, never the SPA fallback.
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            // Last known data stays available if the network drops.
            // The health check is excluded: it must reflect the real server state.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith('/api/') && url.pathname !== '/api/health',
            method: 'GET',
            handler: 'NetworkFirst',
            options: { cacheName: 'api', networkTimeoutSeconds: 5 },
          },
        ],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
});
