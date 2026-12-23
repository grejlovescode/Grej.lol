import { defineConfig } from 'vitest/config';

// Needs a local Supabase stack: `npx supabase start`
export default defineConfig({
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  test: { include: ['tests/db/**/*.test.ts'], testTimeout: 20000 },
});
