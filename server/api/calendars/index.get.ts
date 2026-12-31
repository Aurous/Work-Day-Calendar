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
	if (q) {
		const search = `%${q}%`;
		query.where((qb) =>
			qb
				.where('name', 'like', search)
				.orWhere('id', 'like', search)
				.orWhere('color', 'like', search)
		);
	}

	return query.paginate({ ...pagination, isLengthAware: true });
});
