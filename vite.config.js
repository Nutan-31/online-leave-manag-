import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend (Spring Boot) address. Change it here if your backend runs elsewhere.
const BACKEND = 'http://localhost:8080';

// Port 5500 matters: your backend's CorsConfig allows http://localhost:5500.
const proxy = {
  '/api': {
    target: BACKEND,
    changeOrigin: true,
    configure: (p) => p.on('proxyReq', (req) => req.removeHeader('origin')),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5500, strictPort: true, proxy },
  preview: { port: 5500, strictPort: true, proxy },
});
