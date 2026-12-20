import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// One entry per page, so the public URLs (and the backend's OAuth redirects) stay the same.
const pages = ['index.html', 'cart.html', 'checkout.html', 'payment.html', 'login/login.html', 'login/OTP.html'];

export default defineConfig({
  plugins: [react()],
  server: { port: 5500 },
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((page) => [page.replace('.html', '').replace('/', '-'), resolve(import.meta.dirname, page)])
      ),
    },
  },
});
