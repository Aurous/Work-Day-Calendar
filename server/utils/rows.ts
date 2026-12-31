import type { Knex } from 'knex';

/**
 * Updates one row and returns it. Throws a 404 if it does not exist, and only
 * writes and notifies connected clients when a value actually changed.
 */
export async function updateRow(
	knex: Knex,
	table: 'calendar' | 'event' | 'task',
	id: number,
	values: Record<string, string | number>,
	socketEvent: 'calendar' | 'task'
) {
	const row = await findRow(knex, table, id);

	const hasChanges = Object.entries(values).some(
		([key, value]) => row[key] !== value
	);
	if (!hasChanges) return row;

	const [updated] = await knex(table).where({ id }).update(values, '*');
	getSocket().emit(socketEvent);

	return updated;
}

export async function findRow(
	knex: Knex,
	table: 'calendar' | 'event' | 'task',
	id: number
) {
	const row = await knex(table).where({ id }).first();
	if (!row) {
		throw createError({ statusCode: 404, statusMessage: `${table} not found` });
	}
	return row;
}

/** Throws a 400 if an event refers to a calendar that does not exist. */
export async function requireCalendar(knex: Knex, id: number) {
	if (!(await knex('calendar').where({ id }).first())) {
		throw createError({
			statusCode: 400,
			statusMessage: 'calendarId does not match a calendar',
		});
	}
}
