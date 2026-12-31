export default defineNitroPlugin((nitro) => {
	// The connection is shared by all requests, so it is never destroyed here.
	const knex = getKnex();
	const ready = ensureSchema(knex);

	nitro.hooks.hook('request', async (event) => {
		if (event.path.startsWith('/api')) {
			await ready;
			event.context.knex = knex;
		}
	});
});
