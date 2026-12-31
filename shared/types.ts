// Rows as they are stored in SQLite and returned by the API

export interface Task {
	id: number;
	title: string;
	/** SQLite has no boolean type, so this is 0 or 1 */
	isCompleted: number;
	priority: number;
	/** UTC, "yyyy-MM-dd HH:mm:ss" */
	datetime: string;
}

export interface Calendar {
	id: number;
	name: string;
	color: string;
}

export interface CalendarEvent {
	id: number;
	title: string;
	/** UTC, ISO 8601 */
	startDT: string;
	endDT: string;
	calendarId: number | null;
}
