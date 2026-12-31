import { taskListQuery } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { orderBy, order, q, isCompleted, ...pagination } =
		await getValidatedQuery(event, taskListQuery.parse);

	const query = event.context.knex('task').select('*').orderBy(orderBy, order);
	if (isCompleted) query.where('isCompleted', Number(isCompleted));
	if (q) {
		const search = `%${q}%`;
		query.where((qb) =>
			qb
				.where('title', 'like', search)
				.orWhere('id', 'like', search)
				.orWhere('priority', 'like', search)
				.orWhere('datetime', 'like', search)
		);
	}

	return query.paginate({ ...pagination, isLengthAware: true });
});
