import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'phaser',
              test: /node_modules[\\/]phaser/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
  // Vitest does not load CSS by default, so `?raw` of a stylesheet would be empty
  test: { reporters: ['dot'], css: { include: [/book\.css/] } },
});
