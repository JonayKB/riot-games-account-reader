import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const banner = '/*! Riot Account Reader · © 2026 JonayKB · All rights reserved · https://riot.jonaykb.com · Unauthorised copying or hosting is prohibited */'

// Relative base so the build works on GitHub Pages, the custom domain and locally.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: { postBanner: banner },
    },
  },
})
