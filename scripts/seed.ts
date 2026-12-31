// Fills an empty database with sample data: npm run db:seed
import { DateTime } from 'luxon';
import { ensureSchema, getKnex } from '../server/utils/database.ts';

const db = getKnex();
await ensureSchema(db);

const existing = await Promise.all(
	['calendar', 'event', 'task'].map((table) => db(table).first())
);

if (existing.some(Boolean)) {
	console.log('The database already has data, so nothing was added.');
} else {
	const today = DateTime.local().startOf('day');
	const at = (hour: number, minute = 0) =>
		today.set({ hour, minute }).toUTC().toISO();
	const due = (offset: { days?: number; hours?: number }) =>
		DateTime.utc().plus(offset).toFormat('yyyy-MM-dd HH:mm:ss');

	await db('calendar').insert([
		{ id: 1, name: 'Work', color: '#2563eb' },
		{ id: 2, name: 'Personal', color: '#15803d' },
	]);
	await db('event').insert([
		{ title: 'Standup', startDT: at(9), endDT: at(9, 30), calendarId: 1 },
		{
			title: 'Design review',
			startDT: at(10),
			endDT: at(11, 30),
			calendarId: 1,
		},
		{ title: 'Dentist', startDT: at(11), endDT: at(12), calendarId: 2 },
		{ title: 'Focus time', startDT: at(13), endDT: at(15), calendarId: 1 },
		{
			title: 'Pick up groceries',
			startDT: at(16, 30),
			endDT: at(17),
			calendarId: 2,
		},
	]);
	await db('task').insert([
		{
			title: 'Send the weekly report',
			priority: 5,
			datetime: due({ hours: -3 }),
			isCompleted: 0,
		},
		{
			title: 'Review open pull requests',
			priority: 4,
			datetime: due({ hours: 5 }),
			isCompleted: 0,
		},
		{
			title: 'Prepare sprint demo',
			priority: 3,
			datetime: due({ days: 2, hours: 1 }),
			isCompleted: 0,
		},
		{
			title: 'Renew passport',
			priority: 2,
			datetime: due({ days: 20, hours: 1 }),
			isCompleted: 0,
		},
		{
			title: 'Book team lunch',
			priority: 1,
			datetime: due({ days: -1 }),
			isCompleted: 1,
		},
	]);
	console.log('Added sample calendars, events and tasks.');
}

await db.destroy();
