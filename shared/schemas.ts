import { DateTime } from 'luxon';
import { z } from 'zod';

// Accepts ISO 8601 (with or without an offset) as well as the
// "yyyy-MM-dd HH:mm:ss" form the API returns. No offset means UTC.
// The full date is required: Luxon would fill in the rest of "10:30" or "2099".
const startsWithDate = /^\s*\d{4}-\d{2}-\d{2}/;
const parseUtc = (value: string) =>
	DateTime.fromISO(value.trim().replace(' ', 'T'), { zone: 'utc' });

const dateTime = z
	.string()
	.refine(
		(value) => startsWithDate.test(value) && parseUtc(value).isValid,
		'Enter a valid date and time'
	);

export const TASK_DATETIME_FORMAT = 'yyyy-MM-dd HH:mm:ss';

export const idParams = z.object({
	id: z.coerce.number().int().positive(),
});

export const taskCreateSchema = z.object({
	title: z.string().trim().min(1, 'Title is required').max(255),
	priority: z.number().int().min(0).max(5),
	// stored in UTC, in the format SQLite's datetime() can compare against
	datetime: dateTime.transform((value) =>
		parseUtc(value).toFormat(TASK_DATETIME_FORMAT)
	),
	isCompleted: z.boolean().default(false),
});

// Leaving isCompleted out of an update keeps its current value
export const taskUpdateSchema = taskCreateSchema.extend({
	isCompleted: z.boolean().optional(),
});

export const calendarSchema = z.object({
	name: z.string().trim().min(1, 'Name is required').max(255),
	color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a hex color such as #2563eb'),
});

const eventDateTime = dateTime.transform(
	(value) => parseUtc(value).toISO() as string
);

export const eventSchema = z
	.object({
		title: z.string().trim().min(1, 'Title is required').max(255),
		startDT: eventDateTime,
		endDT: eventDateTime,
		calendarId: z.number().int().positive(),
	})
	.refine(({ startDT, endDT }) => startDT < endDT, {
		message: 'The end must be after the start',
		path: ['endDT'],
	});

const listQuery = z.object({
	order: z.enum(['asc', 'desc']).default('asc'),
	q: z.string().optional(),
	currentPage: z.coerce.number().int().positive().default(1),
	perPage: z.coerce.number().int().min(1).max(100).default(10),
});

export const taskListQuery = listQuery.extend({
	orderBy: z
		.enum(['id', 'title', 'isCompleted', 'priority', 'datetime'])
		.default('id'),
	isCompleted: z.enum(['0', '1']).optional(),
});

export const calendarListQuery = listQuery.extend({
	orderBy: z.enum(['id', 'name', 'color']).default('id'),
});
