import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// For GitHub Pages, relative base works for project pages
export default defineConfig({
  base: './',
  plugins: [react()],
})
