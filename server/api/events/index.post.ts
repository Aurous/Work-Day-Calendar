import { eventSchema } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const values = await readValidatedBody(event, eventSchema.parse);
	const { knex } = event.context;
	await requireCalendar(knex, values.calendarId);

	const [created] = await knex('event').insert(values, '*');
	// events are drawn on the schedule, which listens for "calendar"
	getSocket().emit('calendar');

	setResponseStatus(event, 201);
	return created;
});
