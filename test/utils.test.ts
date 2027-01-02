import { Settings } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fromInputTime, toInputTime } from '../utils/inputTime';
import { layoutSchedule } from '../utils/schedule';
import { textColor } from '../utils/textColor';

// a zone with daylight saving, so that local time and UTC always differ
beforeAll(() => {
	Settings.defaultZone = 'America/New_York';
});
afterAll(() => {
	Settings.defaultZone = 'system';
});

let nextId = 1;
/** Times are local to New York in winter unless they have their own offset. */
const row = (start: string, end: string) => {
	const iso = (time: string) =>
		time.includes('T') ? time : `2027-01-15T${time}-05:00`;
	return {
		id: nextId++,
		title: 'Event',
		startDT: new Date(iso(start)).toISOString(),
		endDT: new Date(iso(end)).toISOString(),
		color: null,
	};
};

describe('layoutSchedule', () => {
	it('shows working hours when there are no events', () => {
		expect(layoutSchedule([])).toEqual({
			startingHour: 8,
			totalHours: 10,
			totalTime: 600,
			totalColumnWidth: 4,
			events: [],
		});
	});

	it('leaves an hour around the events and places them by the minute', () => {
		const layout = layoutSchedule([row('10:15', '11:30')]);

		expect(layout).toMatchObject({ startingHour: 9, totalHours: 4 });
		expect(layout.events[0]).toMatchObject({ rowStart: 76, span: 75 });
	});

	it('stays within the day', () => {
		const layout = layoutSchedule([
			row('00:00', '00:30'),
			row('23:00', '2027-01-16T02:00:00-05:00'),
		]);

		expect(layout).toMatchObject({ startingHour: 0, totalHours: 24 });
		expect(layout.events.map(({ rowStart, span }) => [rowStart, span])).toEqual(
			[
				[1, 30],
				[1381, 60],
			]
		);
	});

	it('puts overlapping events in separate columns and reuses free ones', () => {
		const layout = layoutSchedule([
			row('11:00', '12:00'),
			row('09:00', '10:30'),
			row('10:00', '11:00'),
			row('13:00', '14:00'),
		]);

		expect(
			layout.events.map(({ column, hasOverlap }) => [column, hasOverlap])
		).toEqual([
			[1, true],
			[2, true],
			[1, false],
			[1, false],
		]);
		expect(layout.totalColumnWidth).toBe(6);
	});

	it('gives events that are not whole minutes a whole span', () => {
		const { events } = layoutSchedule([
			row('10:00:10', '11:30:40'),
			row('12:00:00', '12:00:10'),
		]);

		expect(events.map(({ span }) => span)).toEqual([91, 1]);
	});

	it('follows the clock when daylight saving starts', () => {
		// 1:30 to 3:30, which is only an hour because 2:00 to 3:00 is skipped
		const { events } = layoutSchedule([
			row('2027-03-14T01:30:00-05:00', '2027-03-14T03:30:00-04:00'),
		]);

		expect(events[0]?.span).toBe(120);
	});
});

describe('input times', () => {
	it.each(['2027-01-15T14:30:00.000Z', '2027-01-15 14:30:00'])(
		'shows %s in local time',
		(utc) => expect(toInputTime(utc)).toBe('2027-01-15T09:30')
	);

	it('converts local time to UTC, with and without daylight saving', () => {
		expect(fromInputTime('2027-01-15T09:30')).toBe('2027-01-15T14:30:00.000Z');
		expect(fromInputTime('2027-07-15T09:30')).toBe('2027-07-15T13:30:00.000Z');
	});

	it('keeps the seconds of a time that was not edited', () => {
		const original = '2027-01-15 14:30:45';

		expect(fromInputTime('2027-01-15T09:30', original)).toBe(original);
		expect(fromInputTime('2027-01-15T09:31', original)).toBe(
			'2027-01-15T14:31:00.000Z'
		);
	});
});

describe('textColor', () => {
	it.each([
		['#ffffff', '#000000'],
		['#fde047', '#000000'],
		['#000000', '#ffffff'],
		['#2563eb', '#ffffff'],
		['#525252', '#ffffff'],
	])('on %s is %s', (background, text) =>
		expect(textColor(background)).toBe(text)
	);
});
