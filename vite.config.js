import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({  
  plugins: [react()],
  base: process.env.VERCEL ? '/' : '/sam-port',
  assetsInclude: ['**/*.glb', '**/*.hdr'],
  server: {
    host: true,
    port: 5173,
  }
})