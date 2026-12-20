import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite';
import kick from './api/kick.js';
import media from './api/media.js';

function registerMedia(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/kick', kick);
  server.middlewares.use('/api/media', media);
}
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'clip-metadata',
      configureServer: registerMedia,
      configurePreviewServer: registerMedia,
    },
  ],
  resolve: {
    alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
