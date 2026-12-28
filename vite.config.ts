import { defineConfig } from 'vite'
import { compression } from 'vite-plugin-compression2'

export default defineConfig({
  appType: 'mpa', // disable history fallback,
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin', // allow sub ms performance.now()
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'cache-control': 'max-age=10',
    },
  },
  plugins: [
    compression({
      include: /.*/, // compress all files
      algorithms: ['gzip'],
      skipIfLargerOrEqual: false, // alweays create .gz file for uniform requests
    }),
  ],
  build: {
    target: 'es2026',
  },
})
