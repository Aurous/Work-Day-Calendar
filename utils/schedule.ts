import { DateTime } from 'luxon';

export interface ScheduleRow {
	id: number;
	title: string;
	startDT: string;
	endDT: string;
	color: string | null;
}

export interface ScheduleEvent extends ScheduleRow {
	start: DateTime;
	end: DateTime;
	/** Counted from 1. Events that overlap never share a column. */
	column: number;
	hasOverlap: boolean;
	/** One grid row per minute, counted from 1 at the first hour on display */
	rowStart: number;
	span: number;
}

const minuteOfDay = ({ hour, minute, second }: DateTime) =>
	hour * 60 + minute + second / 60;

/** Works out which hours to show and where each event goes, in local time. */
export function layoutSchedule(rows: ScheduleRow[]) {
	// when the last event in each column ends
	const columnEnds: DateTime[] = [];
	const placed = rows
		.map((row) => ({
			...row,
			start: DateTime.fromISO(row.startDT),
			end: DateTime.fromISO(row.endDT),
		}))
		.sort((a, b) => a.start.valueOf() - b.start.valueOf())
		.map((event) => {
			const free = columnEnds.findIndex((end) => end <= event.start);
			const index = free === -1 ? columnEnds.length : free;
			columnEnds[index] = event.end;

			return {
				...event,
				column: index + 1,
				// Times on the clock rather than time passed, so that an event still
				// lines up with the hours when daylight saving starts or ends.
				startMinute: minuteOfDay(event.start),
				endMinute:
					event.end > event.start.endOf('day')
						? 24 * 60
						: minuteOfDay(event.end),
			};
		});

	// Show an hour of space on either side of the events, within the day.
	// Without events, show regular working hours.
	const firstHour = placed.length
		? Math.min(...placed.map(({ start }) => start.hour))
		: 9;
	const lastHour = placed.length
		? Math.max(...placed.map(({ endMinute }) => Math.ceil(endMinute / 60)))
		: 17;
	const startingHour = Math.max(0, firstHour - 1);
	const totalHours = Math.min(24, lastHour + 1) - startingHour;
	const totalTime = totalHours * 60;

	const events = placed.map(
		({ startMinute, endMinute, ...event }): ScheduleEvent => {
			const rowStart = Math.floor(startMinute) - startingHour * 60 + 1;
			// has to be a whole number, or the browser ignores the position
			const span = Math.max(1, Math.round(endMinute - startMinute));

			return {
				...event,
				hasOverlap: placed.some(
					(other) =>
						other.id !== event.id &&
						event.start < other.end &&
						other.start < event.end
				),
				rowStart,
				span: Math.min(span, totalTime - rowStart + 1),
			};
		}
	);

	return {
		startingHour,
		totalHours,
		totalTime,
		totalColumnWidth: Math.max(1, columnEnds.length) * 2 + 2,
		events,
	};
}
