import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import path from 'path'

export default defineConfig({
  base: './', // Use relative paths for Electron
  plugins: [
    react(),
    electron([
      {
        entry: 'electron-main/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            minify: false, // Disable minification for debugging
            sourcemap: true, // Enable source maps for debugging
            rollupOptions: {
              external: ['electron', 'better-sqlite3', 'dotenv'],
              output: {
                format: 'cjs',
                entryFileNames: '[name].js',
                // Preserve variable names and don't mangle
                compact: false,
                // Ensure proper module resolution
                interop: 'auto',
                // Don't tree shake to preserve all code
                preserveModules: false
              }
            }
          },
          resolve: {
            // Ensure electron is properly resolved
            conditions: ['node']
          }
        }
      },
      {
        entry: 'electron-main/preload.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['electron']
            }
          }
        }
      }
    ])
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173
  }
})
