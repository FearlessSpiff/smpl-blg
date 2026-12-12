import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
      vue(),
  vuetify(),
  ],
  // Vuetify 4: pre-bundle overlay modules together so tooltips inside dialogs stack correctly in dev mode
  optimizeDeps: {
    include: [
      'vuetify/components/VOverlay',
      'vuetify/components/VDialog',
      'vuetify/components/VTooltip',
    ],
  },
  server: {
    proxy: {
      '/api': 'http://localhost:9666'
    },
    host: '0.0.0.0'
  }
})
