// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	ssr: true,
	compatibilityDate: '2025-05-15',
	devtools: { enabled: true },

	modules: ['@nuxt/eslint', '@nuxt/icon', '@nuxt/ui'],
	css: ['~/assets/css/main.css'],
	app: {
		head: {
			title: 'Work Day Calendar',
			htmlAttrs: { lang: 'en' },
		},
	},
	vite: {
		optimizeDeps: {
			// Bundle these up front. Otherwise Vite finds them on the first visit
			// and reloads its dependencies while the page is hydrating.
			include: ['luxon', 'socket.io-client', 'zod'],
		},
	},
	nitro: {
		experimental: {
			websocket: true,
		},
	},
});
