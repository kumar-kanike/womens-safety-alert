import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    env: { JWT_SECRET: 'test-secret-for-vitest', NOTIFICATION_MODE: 'mock' },
    environment: 'node',
    include: ['src/**/*.test.js'],
    testTimeout: 30000,
    hookTimeout: 30000,
    teardownTimeout: 10000,
  },
});