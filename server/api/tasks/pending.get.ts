export default defineEventHandler((event) =>
	event.context
		.knex('task')
		.select('*')
		.where('isCompleted', 0)
		.whereRaw("datetime > datetime('now')")
		.orderBy([
			{ column: 'datetime', order: 'asc' },
			{ column: 'priority', order: 'desc' },
		])
		.limit(6)
);
