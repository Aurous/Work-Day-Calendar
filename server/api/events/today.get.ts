export default defineEventHandler((event) =>
	event.context
		.knex('event')
		.leftJoin('calendar', 'calendar.id', 'event.calendarId')
		.select('event.*', 'calendar.color')
		.whereRaw("date(startDT, 'localtime') = date('now', 'localtime')")
);
