import type { Knex } from 'knex';

/** Keeps rows where any column contains the text, taking % and _ literally. */
export function whereContains(
	query: Knex.QueryBuilder,
	columns: string[],
	text: string
) {
	const search = `%${text.replace(/[!%_]/g, '!$&')}%`;
	query.where((qb) =>
		columns.forEach((column) =>
			qb.orWhereRaw("?? like ? escape '!'", [column, search])
		)
	);
}
