import { defineConfig } from 'vite';

const localApi = {
  '/api': 'http://127.0.0.1:8000',
};

export default defineConfig({
  server: { proxy: localApi },
  preview: { proxy: localApi },
});
