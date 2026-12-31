import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		// the first test waits for a full production build of the app
		hookTimeout: 180_000,
	},
});
