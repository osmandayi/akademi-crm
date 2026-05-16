import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@faker-js')) return 'vendor-faker'
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-recharts'
          if (id.includes('@radix-ui')) return 'vendor-radix'
          if (id.includes('@tanstack')) return 'vendor-tanstack'
          if (id.includes('date-fns')) return 'vendor-date-fns'
          if (id.includes('papaparse')) return 'vendor-papaparse'
          if (id.includes('react-router')) return 'vendor-router'
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('scheduler/')
          )
            return 'vendor-react'
          return undefined
        },
      },
    },
  },
})
