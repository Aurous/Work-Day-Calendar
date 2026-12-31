export default defineEventHandler((event) =>
	event.context
		.knex('task')
		.select('*')
		.where('isCompleted', 0)
		.whereRaw("datetime <= datetime('now')")
		.orderBy([
			{ column: 'priority', order: 'desc' },
			{ column: 'datetime', order: 'asc' },
		])
		.limit(6)
);
