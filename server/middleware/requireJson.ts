/**
 * Only accepts writes sent as JSON. Browsers ask permission (a CORS preflight)
 * before sending JSON to another site, which this app never grants, so other
 * websites cannot change data here.
 */
export default defineEventHandler((event) => {
	if (!event.path.startsWith('/api')) return;
	if (['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return;

	const [type] = (getHeader(event, 'content-type') ?? '').split(';');
	if (type.trim().toLowerCase() !== 'application/json') {
		throw createError({
			statusCode: 415,
			statusMessage: 'Send the request body as application/json',
		});
	}
});
