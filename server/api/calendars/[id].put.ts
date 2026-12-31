import { calendarSchema, idParams } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, idParams.parse);
	const calendar = await readValidatedBody(event, calendarSchema.parse);

	return updateRow(event.context.knex, 'calendar', id, calendar, 'calendar');
});
