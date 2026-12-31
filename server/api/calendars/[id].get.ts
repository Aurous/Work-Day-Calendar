import { idParams } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, idParams.parse);

	return findRow(event.context.knex, 'calendar', id);
});
