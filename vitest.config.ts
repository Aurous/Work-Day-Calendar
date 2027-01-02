import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		// leaves out copies of the tests in git worktrees inside this folder
		include: ['test/**/*.test.ts'],
		// the first test waits for a full production build of the app
		hookTimeout: 180_000,
	},
});
