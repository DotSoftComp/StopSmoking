import { defineConfig } from 'vitest/config';

// Les tests de jour logique forcent le fuseau Europe/Paris (changements d'heure) via TZ.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    pool: 'forks',
    env: { TZ: 'Europe/Paris' },
    testTimeout: 400_000,
  },
});
