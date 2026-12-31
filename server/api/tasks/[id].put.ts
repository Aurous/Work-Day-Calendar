import { idParams, taskUpdateSchema } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, idParams.parse);
	const { isCompleted, ...task } = await readValidatedBody(
		event,
		taskUpdateSchema.parse
	);

	return updateRow(
		event.context.knex,
		'task',
		id,
		isCompleted === undefined
			? task
			: { ...task, isCompleted: Number(isCompleted) },
		'task'
	);
});
