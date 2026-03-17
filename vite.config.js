import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: {
      entry: './index.ts',
      name: 'main',
      fileName: 'bundle',
      formats: ['iife']
    },
    minify: 'terser',
    terserOptions: {
      keep_classnames: true,
      keep_fnames: true,
      mangle: {
        reserved: ['debug', 'ev', 't', 'action', 'set', 'get', 'key', 'eventHandler', 'get', 'Keybindings', 'eventTarget', 'gateFunction']
      }
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  }
})

