import { calendarListQuery } from '#shared/schemas';

export default defineEventHandler(async (event) => {
	const { orderBy, order, q, ...pagination } = await getValidatedQuery(
		event,
		calendarListQuery.parse
	);

	const query = event.context
		.knex('calendar')
		.select('*')
		.orderBy(orderBy, order);
	if (q) whereContains(query, ['name', 'id', 'color'], q);

	return query.paginate({ ...pagination, isLengthAware: true });
});
