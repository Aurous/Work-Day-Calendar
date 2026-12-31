import { eventSchema, idParams } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, idParams.parse);
	const values = await readValidatedBody(event, eventSchema.parse);
	const { knex } = event.context;

	const calendar = await knex('calendar')
		.where({ id: values.calendarId })
		.first();
	if (!calendar) {
		throw createError({
			statusCode: 400,
			statusMessage: 'calendarId does not match a calendar',
		});
	}

	// events are drawn on the schedule, which listens for "calendar"
	return updateRow(knex, 'event', id, values, 'calendar');
});
