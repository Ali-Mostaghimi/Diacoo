import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // `npm run dev` talks to Django on port 8000 through the same origin.
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
  // `npm test`: unit and component tests in jsdom. Browser tests live in e2e/.
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
