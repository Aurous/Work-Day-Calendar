import { $fetch, fetch, setup, url } from '@nuxt/test-utils/e2e';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io } from 'socket.io-client';
import { afterAll, describe, expect, it } from 'vitest';
import type { Calendar, CalendarEvent, Task } from '../shared/types';

const dir = mkdtempSync(join(tmpdir(), 'work-day-calendar-'));
const databaseFile = join(dir, 'test.sqlite3');
afterAll(() => rmSync(dir, { recursive: true, force: true }));

await setup({
	browser: false,
	env: { DATABASE_FILE: databaseFile },
});

const send = (method: string, path: string, body: unknown) =>
	fetch(path, {
		method,
		headers: { 'content-type': 'application/json' },
		body: typeof body === 'string' ? body : JSON.stringify(body),
	});

const task = {
	title: 'Write tests',
	priority: 3,
	datetime: '2099-01-02T10:00:00-05:00',
};

async function createTask(overrides = {}): Promise<Task> {
	const response = await send('POST', '/api/tasks', { ...task, ...overrides });
	expect(response.status).toBe(201);
	return response.json();
}

async function createCalendar(): Promise<Calendar> {
	const response = await send('POST', '/api/calendars', {
		name: 'Work',
		color: '#2563eb',
	});
	expect(response.status).toBe(201);
	return response.json();
}

const eventTimes = {
	startDT: '2099-01-01T09:00:00.000Z',
	endDT: '2099-01-01T09:30:00.000Z',
};

async function createEvent(overrides = {}): Promise<CalendarEvent> {
	const response = await send('POST', '/api/events', {
		title: 'Standup',
		...eventTimes,
		...overrides,
	});
	expect(response.status).toBe(201);
	return response.json();
}

/** Resolves once a connected client hears `name` as a result of `action`. */
async function expectNotification(
	name: string,
	action: () => Promise<unknown>
) {
	const socket = io(url('/'));
	try {
		await new Promise<void>((resolve, reject) => {
			socket.on('connect', resolve);
			socket.on('connect_error', reject);
		});
		const notified = new Promise<void>((resolve) =>
			socket.on(name, () => resolve())
		);
		await action();
		await notified;
	} finally {
		socket.disconnect();
	}
}

describe('creating tasks', () => {
	it('stores the task with its due date in UTC', async () => {
		const created = await createTask();

		expect(created).toMatchObject({
			title: 'Write tests',
			priority: 3,
			datetime: '2099-01-02 15:00:00',
			isCompleted: 0,
		});
		expect(await $fetch(`/api/tasks/${created.id}`)).toEqual(created);
	});

	it.each([
		['an empty body', {}],
		['a blank title', { ...task, title: '  ' }],
		['a priority out of range', { ...task, priority: 6 }],
		['an invalid date', { ...task, datetime: 'tomorrow' }],
		['a time without a date', { ...task, datetime: '10:30' }],
		['a year without a date', { ...task, datetime: '2099' }],
		['malformed JSON', '{"title":'],
	])('rejects %s with a 400', async (_name, body) => {
		expect((await send('POST', '/api/tasks', body)).status).toBe(400);
	});

	it.each([undefined, 'text/plain', 'application/x-www-form-urlencoded'])(
		'rejects a body sent as %s with a 415',
		async (type) => {
			const body = new Blob([JSON.stringify(task)], { type });
			const response = await fetch('/api/tasks', { method: 'POST', body });
			expect(response.status).toBe(415);
		}
	);

	it('tells connected clients about the new task', () =>
		expectNotification('task', () => createTask()));
});

describe('updating tasks', () => {
	it('saves the new values', async () => {
		const { id } = await createTask();
		const response = await send('PUT', `/api/tasks/${id}`, {
			...task,
			title: 'Renamed',
			isCompleted: true,
		});

		expect(response.status).toBe(200);
		expect(await $fetch(`/api/tasks/${id}`)).toMatchObject({
			title: 'Renamed',
			isCompleted: 1,
		});
	});

	it('keeps isCompleted when it is left out', async () => {
		const { id } = await createTask({ isCompleted: true });
		const response = await send('PUT', `/api/tasks/${id}`, task);

		expect(await response.json()).toMatchObject({ isCompleted: 1 });
	});

	it('returns 400 for invalid data and 404 for an unknown task', async () => {
		const { id } = await createTask();

		expect((await send('PUT', `/api/tasks/${id}`, {})).status).toBe(400);
		expect((await send('PUT', '/api/tasks/99999', task)).status).toBe(404);
		expect((await send('PUT', '/api/tasks/abc', task)).status).toBe(400);
	});
});

describe('update notifications', () => {
	it('tells connected clients about a changed task', async () => {
		const { id } = await createTask();
		await expectNotification('task', () =>
			send('PUT', `/api/tasks/${id}`, { ...task, title: 'Changed' })
		);
	});

	it('tells connected clients about a changed calendar', async () => {
		const { id } = await createCalendar();
		await expectNotification('calendar', () =>
			send('PUT', `/api/calendars/${id}`, { name: 'Home', color: '#15803d' })
		);
	});

	it('tells connected clients about a changed event', async () => {
		const { id: calendarId } = await createCalendar();
		const { id } = await createEvent({ calendarId });
		await expectNotification('calendar', () =>
			send('PUT', `/api/events/${id}`, {
				title: 'Changed',
				...eventTimes,
				calendarId,
			})
		);
	});

	it('stays quiet when nothing changed', async () => {
		const { id } = await createTask();
		const received: string[] = [];
		const socket = io(url('/'));
		try {
			await new Promise<void>((resolve) => socket.on('connect', resolve));
			socket.onAny((name) => received.push(name));
			const calendar = new Promise<void>((resolve) =>
				socket.on('calendar', () => resolve())
			);
			await send('PUT', `/api/tasks/${id}`, task);
			// messages arrive in order, so one for the task would come first
			await createCalendar();
			await calendar;
		} finally {
			socket.disconnect();
		}

		expect(received).toEqual(['calendar']);
	});
});

describe('reading tasks', () => {
	it('returns 404 for an unknown task', async () => {
		expect((await fetch('/api/tasks/99999')).status).toBe(404);
	});

	it('sorts open tasks into pending and overdue', async () => {
		const late = await createTask({ datetime: '2001-01-01', priority: 5 });
		const next = await createTask({ datetime: '2098-01-01' });
		const done = await createTask({
			datetime: '2000-01-01',
			priority: 5,
			isCompleted: true,
		});
		const ids = async (list: string) =>
			(await $fetch<Task[]>(`/api/tasks/${list}`)).map(({ id }) => id);

		const overdue = await ids('overdue');
		const pending = await ids('pending');
		expect(overdue).toContain(late.id);
		expect(overdue).not.toContain(done.id);
		expect(overdue).not.toContain(next.id);
		expect(pending).toContain(next.id);
		expect(pending).not.toContain(late.id);
	});

	it('lists the six most urgent open tasks as incomplete', async () => {
		const done = await createTask({
			priority: 5,
			datetime: '1990-01-01',
			isCompleted: true,
		});
		const urgent: number[] = [];
		for (const year of [1996, 1995, 1994, 1993, 1992, 1991, 1990]) {
			const { id } = await createTask({
				priority: 5,
				datetime: `${year}-01-01`,
			});
			urgent.unshift(id);
		}
		const ids = (await $fetch<Task[]>('/api/tasks/incomplete')).map(
			({ id }) => id
		);

		expect(ids).toEqual(urgent.slice(0, 6));
		expect(ids).not.toContain(done.id);
	});

	it('searches, pages and rejects unknown sort columns', async () => {
		await createTask({ title: 'Needle one' });
		await createTask({ title: 'Needle two' });
		const page = await $fetch<{ data: Task[]; pagination: { total: number } }>(
			'/api/tasks?q=needle&perPage=1&orderBy=title&order=desc'
		);

		expect(page.data.map(({ title }) => title)).toEqual(['Needle two']);
		expect(page.pagination.total).toBe(2);
		expect((await fetch('/api/tasks?orderBy=nope')).status).toBe(400);
	});

	it.each(['%', '_', '!'])('searches for a literal %s', async (character) => {
		const title = `Literal ${character} sign`;
		await createTask({ title });
		await createTask({ title: 'Literal plain sign' });
		const q = encodeURIComponent(`l ${character} s`);
		const page = await $fetch<{ data: Task[] }>(`/api/tasks?q=${q}`);

		expect(page.data.map(({ title }) => title)).toEqual([title]);
	});
});

describe('calendars', () => {
	it('searches for a literal %', async () => {
		const { id } = await createCalendar();
		const list = (q: string) =>
			$fetch<{ data: Calendar[] }>(`/api/calendars?perPage=100&q=${q}`);

		expect((await list('%25')).data).toEqual([]);
		expect((await list('work')).data.map(({ id }) => id)).toContain(id);
	});

	it('reads one calendar and returns 404 for an unknown one', async () => {
		const created = await createCalendar();

		expect(await $fetch(`/api/calendars/${created.id}`)).toEqual(created);
		expect((await fetch('/api/calendars/99999')).status).toBe(404);
	});

	it('searches, sorts and pages calendars', async () => {
		for (const name of ['Needle a', 'Needle c', 'Needle b']) {
			await send('POST', '/api/calendars', { name, color: '#2563eb' });
		}
		const list = (currentPage: number) =>
			$fetch<{ data: Calendar[]; pagination: object }>(
				`/api/calendars?q=needle&orderBy=name&perPage=2&currentPage=${currentPage}`
			);
		const [first, second] = [await list(1), await list(2)];

		expect(first.data.map(({ name }) => name)).toEqual([
			'Needle a',
			'Needle b',
		]);
		expect(second.data.map(({ name }) => name)).toEqual(['Needle c']);
		// the event form relies on this to load every calendar
		expect(first.pagination).toMatchObject({ total: 3, lastPage: 2 });
	});

	it('updates a calendar', async () => {
		const { id } = await createCalendar();
		const values = { name: 'Home', color: '#15803d' };

		const response = await send('PUT', `/api/calendars/${id}`, values);
		expect(await response.json()).toEqual({ id, ...values });
		expect(
			(await send('PUT', `/api/calendars/${id}`, { ...values, color: 'red' }))
				.status
		).toBe(400);
		expect((await send('PUT', '/api/calendars/99999', values)).status).toBe(
			404
		);
	});
});

describe('events', () => {
	it('stores an event with its times in UTC', async () => {
		const { id: calendarId } = await createCalendar();
		const created = await createEvent({
			startDT: '2099-01-01T09:00:00-05:00',
			endDT: '2099-01-01T10:00:00-05:00',
			calendarId,
		});

		expect(created).toEqual({
			id: created.id,
			title: 'Standup',
			startDT: '2099-01-01T14:00:00.000Z',
			endDT: '2099-01-01T15:00:00.000Z',
			calendarId,
		});
		expect(await $fetch(`/api/events/${created.id}`)).toEqual(created);
	});

	it("updates an event and lists it with its calendar's color", async () => {
		const { id: calendarId, color } = await createCalendar();
		const { id } = await createEvent({ calendarId });
		const start = new Date();
		const values = {
			title: 'Renamed',
			startDT: start.toISOString(),
			endDT: new Date(start.getTime() + 60_000).toISOString(),
			calendarId,
		};

		const response = await send('PUT', `/api/events/${id}`, values);
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ id, ...values });
		expect(await $fetch('/api/events/today')).toContainEqual({
			id,
			...values,
			color,
		});
	});

	it.each([
		['a blank title', { title: ' ' }],
		['an invalid date', { startDT: 'tomorrow' }],
		['an end that is not after the start', { endDT: eventTimes.startDT }],
		['an unknown calendar', { calendarId: 99999 }],
	])('rejects %s with a 400', async (_name, overrides) => {
		const { id: calendarId } = await createCalendar();
		const { id } = await createEvent({ calendarId });
		const body = { title: 'Standup', ...eventTimes, calendarId, ...overrides };

		expect((await send('POST', '/api/events', body)).status).toBe(400);
		expect((await send('PUT', `/api/events/${id}`, body)).status).toBe(400);
	});

	it('returns 404 for an unknown event', async () => {
		const { id: calendarId } = await createCalendar();
		const body = { title: 'Standup', ...eventTimes, calendarId };

		expect((await fetch('/api/events/99999')).status).toBe(404);
		expect((await send('PUT', '/api/events/99999', body)).status).toBe(404);
	});

	it('tells connected clients about the new event', async () => {
		const { id: calendarId } = await createCalendar();
		await expectNotification('calendar', () => createEvent({ calendarId }));
	});
});

describe('pages', () => {
	it.each([
		'/',
		'/tasks',
		'/tasks/new',
		'/calendars',
		'/calendars/new',
		'/events/new',
	])('renders %s', async (path) => {
		expect((await fetch(path)).status).toBe(200);
	});

	it('renders the edit page of an event', async () => {
		const { id: calendarId } = await createCalendar();
		const { id } = await createEvent({ calendarId });
		expect((await fetch(`/events/${id}`)).status).toBe(200);
	});

	it.each(['/tasks/99999', '/events/99999'])(
		'shows a 404 page for %s',
		async (path) => {
			expect((await fetch(path)).status).toBe(404);
		}
	);
});
