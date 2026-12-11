import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-icon.svg'],
      manifest: {
        name: 'Pagaro Invoice - Nota Konveksi',
        short_name: 'Pagaro',
        description: 'Aplikasi nota pembayaran dan rekap order konveksi Pagaro (sablon, jersey, bordir).',
        theme_color: '#991B1B',
        background_color: '#0F0F12',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        lang: 'id',
        icons: [
          {
            src: 'pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          exceljs: ['exceljs'],
          pdf: ['jspdf', 'html-to-image'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});
