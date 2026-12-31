import { eventSchema, idParams } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, idParams.parse);
	const values = await readValidatedBody(event, eventSchema.parse);
	const { knex } = event.context;
	await requireCalendar(knex, values.calendarId);

	// events are drawn on the schedule, which listens for "calendar"
	return updateRow(knex, 'event', id, values, 'calendar');
});
