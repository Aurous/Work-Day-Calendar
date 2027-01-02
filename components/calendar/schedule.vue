<script setup lang="ts">
	import { DateTime } from 'luxon';

	const { data, execute } = await useFetch<ScheduleRow[]>('/api/events/today', {
		default: () => [],
	});

	const schedule = computed(() => layoutSchedule(data.value));

	const { on } = useSocket();
	onMounted(() => on('calendar', () => execute()));

	// The server decides when a new day starts. That is on the hour here too,
	// even if its time zone is another one.
	watch(useNow('hour'), () => execute());

	function getEventStyle(event: ScheduleEvent) {
		const { rowStart, span, column, hasOverlap } = event;

		let colSpan = 2;
		const pref = true;
		// TODO: move this to a preference
		if (pref && !hasOverlap) colSpan = schedule.value.totalColumnWidth - 2;
		const fontSize = span < 30 ? 'xs' : 'md';
		const padding = span < 30 ? 0.25 : 2;
		const backgroundColor = event.color ?? '#525252';

		return {
			backgroundColor,
			color: textColor(backgroundColor),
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
					gridTemplateRows: `repeat(${schedule.totalTime}, minmax(0, .25fr))`,
				}"
			>
				<div
					v-for="(hour, index) in schedule.totalHours"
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
								`${String(schedule.startingHour + (hour - 1)).padStart(2, '0')}:00`,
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
					gridTemplateRows: `repeat(${schedule.totalTime}, minmax(0, .25fr))`,
					gridTemplateColumns: `repeat(${schedule.totalColumnWidth}, minmax(0, 1fr))`,
				}"
			>
				<NuxtLink
					v-for="event in schedule.events"
					:key="event.id"
					:to="`/events/${event.id}`"
					class="flex justify-between truncate rounded-sm border"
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
