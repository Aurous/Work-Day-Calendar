import { taskCreateSchema } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const task = await readValidatedBody(event, taskCreateSchema.parse);

	const [created] = await event.context
		.knex('task')
		.insert({ ...task, isCompleted: Number(task.isCompleted) }, '*');
	getSocket().emit('task');

	setResponseStatus(event, 201);
	return created;
});
