import { taskListQuery } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { orderBy, order, q, isCompleted, ...pagination } =
		await getValidatedQuery(event, taskListQuery.parse);

	const query = event.context.knex('task').select('*').orderBy(orderBy, order);
	if (isCompleted) query.where('isCompleted', Number(isCompleted));
	if (q) whereContains(query, ['title', 'id', 'priority', 'datetime'], q);

	return query.paginate({ ...pagination, isLengthAware: true });
});
