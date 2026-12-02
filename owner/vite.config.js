import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
// Owner (seller) panel — port 5175
export default defineConfig({
  plugins: [tailwindcss()],
  server: { port: 5175 },
})
