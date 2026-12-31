import type { Knex } from 'knex';

declare module 'h3' {
	interface H3EventContext {
		knex: Knex;
	}
}
