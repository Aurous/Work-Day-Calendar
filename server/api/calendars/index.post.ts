import { calendarSchema } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const calendar = await readValidatedBody(event, calendarSchema.parse);

	const [created] = await event.context.knex('calendar').insert(calendar, '*');
	getSocket().emit('calendar');

	setResponseStatus(event, 201);
	return created;
});
