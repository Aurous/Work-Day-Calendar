<script setup lang="ts">
	import { DateTime, Interval } from 'luxon';

	interface eventBase {
		id: number;
		title: string;
		startDT: string;
		endDT: string;
		color: string | null;
	}

	interface eventWithDateTime extends eventBase {
		start: DateTime<boolean>;
		end: DateTime<boolean>;
		interval: Interval;
	}

	interface point {
		time: DateTime<true>;
		type: 'start' | 'end';
		event: eventBase;
	}

	interface eventsWithColumn extends eventWithDateTime {
		column: number;
	}

	const { data, execute } = await useFetch('/api/events/today', {
		default: () => [],
	});

	const scheduleData = computed(() => {
		const used = new Set<number>();
		const active = new Map<number, number>();

		let maxColumnWidth = 1;
		const events = data.value
			.flatMap((data: eventBase): point => {
				const start = DateTime.fromISO(data.startDT, {
					zone: DateTime.local().zoneName,
				});
				const end = DateTime.fromISO(data.endDT, {
					zone: DateTime.local().zoneName,
				});
				const event = {
					...data,
					start,
					end,
					interval: Interval.fromDateTimes(start, end),
				};
				return [
					{ time: event.start, type: 'start' as const, event },
					{ time: event.end, type: 'end' as const, event },
				];
			})
			.sort(
				({ time: timeA, type }, { time: timeB }) =>
					timeA.valueOf() - timeB.valueOf() || (type === 'end' ? -1 : 1)
			)
			.reduce((events, { event, type }) => {
				const { id } = event;
				if (type === 'start') {
					// Assign next free column
					let column = 1;
					while (used.has(column)) column++;
					used.add(column);
					active.set(id, column);
					if (column > maxColumnWidth) maxColumnWidth = column;
					// Store event with column
					events.push({
						...event,
						size: active.size,
						column,
					});
				} else {
					const column = active.get(id);
					used.delete(column);
					active.delete(id);
				}

				return events;
			}, [])
			.map((event, _index, events) => ({
				...event,
				hasOverlap: events.some(
					(other) =>
						other.id !== event.id &&
						event.start < other.end &&
						other.start < event.end
				),
			}));

		// Show an hour of space on either side of the events, within the day.
		// Without events, show regular working hours.
		const endOfDay = DateTime.local().endOf('day');
		const firstHour = events.length
			? Math.min(...events.map(({ start }) => start.hour))
			: 9;
		const lastHour = events.length
			? Math.max(
					...events.map(({ end }) =>
						end > endOfDay ? 24 : Math.ceil(end.hour + end.minute / 60)
					)
				)
			: 17;
		const startingHour = Math.max(0, firstHour - 1);
		const totalHours = Math.min(24, lastHour + 1) - startingHour;

		return {
			totalTime: totalHours * 60,
			totalHours,
			startingHour,
			totalColumnWidth: maxColumnWidth * 2 + 2,
			events,
		};
	});

	const totalTime = computed(() => scheduleData.value.totalTime);
	const totalHours = computed(() => scheduleData.value.totalHours);
	const startingHour = computed(() => scheduleData.value.startingHour);
	const totalColumnWidth = computed(() => scheduleData.value.totalColumnWidth);
	const events = computed(() => scheduleData.value.events);

	const { on } = useSocket();
	onMounted(() => on('calendar', () => execute()));

	function getEventStyle(event: eventsWithColumn) {
		const { start, interval, column, color, hasOverlap } = event;
		// one grid row per minute, counted from the first hour on display
		const rowStart = (start.hour - startingHour.value) * 60 + start.minute + 1;
		// a span has to be a whole number, or the browser ignores the position
		const span = Math.min(
			Math.max(1, Math.round(interval.length('minutes'))),
			totalTime.value - rowStart + 1
		);

		let colSpan = 2;
		const pref = true;
		// TODO: move this to a preference
		if (pref && !hasOverlap) colSpan = totalColumnWidth.value - 2;
		const fontSize = span < 30 ? 'xs' : 'md';
		const padding = span < 30 ? 0.25 : 2;

		return {
			backgroundColor: color ?? '#525252',
			gridRow: `${rowStart} / span ${span}`,
			gridColumn: `${column * 2} / span ${colSpan}`,
			fontSize: `var(--text-${fontSize})`,
			paddingLeft: `calc(var(--spacing) * 2)`,
			paddingRight: `calc(var(--spacing) * 2)`,
			paddingTop: `calc(var(--spacing) * ${padding})`,
		};
	}
</script>

<template>
	<div class="relative grid h-full w-full grid-cols-1">
		<!-- the last grid column is always free, so this covers no event -->
		<UButton
			to="/events/new"
			icon="i-lucide-plus"
			aria-label="New event"
			title="New event"
			class="absolute top-2 right-2 z-10"
		/>
		<div class="col-start-1 row-start-1">
			<div
				class="grid h-full"
				:style="{
					gridTemplateRows: `repeat(${totalTime}, minmax(0, .25fr))`,
				}"
			>
				<div
					v-for="(hour, index) in totalHours"
					:key="hour"
					class="flex place-items-center"
					:class="index > 0 ? 'border-t' : ''"
					:style="{
						gridRow: `span 60`,
					}"
				>
					<div class="self-start pt-1 pl-2">
						{{
							DateTime.fromFormat(
								`${String(startingHour + (hour - 1)).padStart(2, '0')}:00`,
								'T'
							).toFormat('t')
						}}
					</div>
				</div>
			</div>
		</div>
		<div class="col-start-1 row-start-1">
			<div
				class="grid h-full"
				:style="{
					gridTemplateRows: `repeat(${totalTime}, minmax(0, .25fr))`,
					gridTemplateColumns: `repeat(${totalColumnWidth}, minmax(0, 1fr))`,
				}"
			>
				<NuxtLink
					v-for="event in events"
					:key="event.id"
					:to="`/events/${event.id}`"
					class="flex justify-between truncate rounded-sm border text-white"
					:style="getEventStyle(event)"
				>
					<div class="truncate leading-tight font-semibold">
						{{ event.title }}
					</div>
					<div class="truncate leading-tight opacity-80">
						{{ event.start.toFormat('h:mma') }} -
						{{ event.end.toFormat('h:mma') }}
					</div>
				</NuxtLink>
			</div>
		</div>
	</div>
</template>
