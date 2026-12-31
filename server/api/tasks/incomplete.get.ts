export default defineEventHandler((event) =>
	event.context
		.knex('task')
		.select('*')
		.where('isCompleted', 0)
		.orderBy([
			{ column: 'priority', order: 'desc' },
			{ column: 'datetime', order: 'asc' },
		])
		.limit(6)
);
