import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3006,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path,
        // Security: Only allow HTTPS in production
        secure: process.env.NODE_ENV === 'production',
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: process.env.NODE_ENV === 'development', // Disable sourcemaps in prod for security
  },
  define: {
    // Remove sensitive environment variables from bundle
    'process.env': JSON.stringify(
      process.env.NODE_ENV === 'production' 
        ? { NODE_ENV: 'production' }
        : process.env
    )
  }
});
