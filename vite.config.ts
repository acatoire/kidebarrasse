import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      // The fonts too: the app opens without a network
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        importScripts: ['/push.js'],
        globIgnores: ['push.js'],
      },
      manifest: {
        name: 'Kidébarrasse',
        short_name: 'Kidébarrasse',
        description: "Les tâches, les goBilles et l'argent de poche de toute la famille.",
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#12627a',
        theme_color: '#ddf1f0',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
