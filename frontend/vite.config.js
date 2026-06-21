import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite elegido sobre Next.js: este proyecto es una SPA pura que
// consume una API REST externa (no necesita SSR/SSG ni rutas API
// propias), por lo que Vite ofrece un setup mas ligero y un dev
// server mucho mas rapido para este caso de uso.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
