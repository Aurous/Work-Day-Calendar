import type { Knex as KnexType } from 'knex';
import Knex from 'knex';
import { attachPaginate } from 'knex-paginate';

let knex: KnexType | null = null;

export function getKnex() {
	if (knex) return knex;

	knex = Knex({
		client: 'better-sqlite3',
		connection: {
			filename: process.env.DATABASE_FILE || './server/database.sqlite3',
		},
		useNullAsDefault: true,
	});
	attachPaginate();

	return knex;
}

/** Creates any table that does not exist yet. Safe to run on every start. */
export async function ensureSchema(db: KnexType) {
	if (!(await db.schema.hasTable('calendar'))) {
		await db.schema.createTable('calendar', (table) => {
			table.increments('id').primary();
			table.string('name');
			table.string('color');
		});
	}
	if (!(await db.schema.hasTable('task'))) {
		await db.schema.createTable('task', (table) => {
			table.increments('id').primary();
			table.string('title');
			table.boolean('isCompleted');
			table.integer('priority');
			table.datetime('datetime');
		});
	}
	if (!(await db.schema.hasTable('event'))) {
		await db.schema.createTable('event', (table) => {
			table.increments('id').primary();
			table.string('title');
			table.datetime('startDT');
			table.datetime('endDT');
			table.integer('calendarId').unsigned().references('calendar.id');
		});
	}
}
