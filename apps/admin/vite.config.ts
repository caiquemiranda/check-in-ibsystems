import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'CHECKIN_')
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
              },
              {
                name: 'ui',
                test: /node_modules[\\/](@base-ui|@floating-ui|lucide-react|sonner)[\\/]/,
              },
              { name: 'vendor', test: /node_modules/ },
            ],
          },
        },
      },
    },
    server: {
      fs: {
        allow: ['.', '../../brand'],
      },
      proxy: {
        '/api': {
          target: env.CHECKIN_API_URL ?? 'http://localhost:8080',
          changeOrigin: false,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
        '@brand': path.resolve(import.meta.dirname, '../../brand'),
      },
    },
  }
})
