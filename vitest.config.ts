import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Phaser needs a DOM even when headless; tests/setup.ts fills the gaps jsdom leaves.
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
  },
});
