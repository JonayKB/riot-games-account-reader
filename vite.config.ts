import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { site } from './scripts/vite/site.ts'

const banner = '/*! Account Reader · © 2026 JonayKB · All rights reserved · https://riot.jonaykb.com · Unauthorised copying or hosting is prohibited */'

// Relative base so the build works on GitHub Pages, the custom domain and locally.
export default defineConfig({
  base: './',
  plugins: [react(), site()],
  build: {
    // The League catalog (~760 kB) is data loaded on demand by the Wrapped gallery, never on start.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: { postBanner: banner },
    },
  },
})
