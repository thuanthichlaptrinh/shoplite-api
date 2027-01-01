import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          globals: true,
          include: ['src/**/tests/unit/**/*.spec.ts'],
        },
      },
      {
        test: {
          name: 'feature',
          globals: true,
          include: ['src/**/tests/feature/**/*.spec.ts', 'test/feature/**/*.spec.ts'],
          globalSetup: ['./test/feature-global-setup.ts'],
          // Every file shares one database.
          fileParallelism: false,
        },
      },
    ],
  },
});
