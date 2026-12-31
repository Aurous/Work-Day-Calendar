<script setup lang="ts">
	import { eventSchema } from '#shared/schemas';
	import type { Calendar, CalendarEvent } from '#shared/types';
	import { DateTime } from 'luxon';

	const { event } = defineProps<{ event?: CalendarEvent }>();

	// matches the value format of <input type="datetime-local">
	const inputFormat = "yyyy-MM-dd'T'HH:mm";

	const { data: calendars, status } = useFetch<{ data: Calendar[] }>(
		'/api/calendars',
		{ query: { orderBy: 'name', perPage: 100 } }
	);
	const calendarItems = computed(
		() =>
			calendars.value?.data.map(({ id, name }) => ({
				label: name,
				value: id,
			})) ?? []
	);

	// the API stores UTC, the form shows the user's local time
	const nextHour = DateTime.local().plus({ hours: 1 }).startOf('hour');
	const start = event ? DateTime.fromISO(event.startDT) : nextHour;
	const end = event
		? DateTime.fromISO(event.endDT)
		: nextHour.plus({ hours: 1 });
	const state = reactive({
		title: event?.title ?? '',
		calendarId: event?.calendarId ?? undefined,
		startDT: start.toFormat(inputFormat),
		endDT: end.toFormat(inputFormat),
	});

	const { saving, save } = useSave();

	const toUtc = (local: string) => DateTime.fromISO(local).toUTC().toISO();

	const onSubmit = () =>
		save({
			url: event ? `/api/events/${event.id}` : '/api/events',
			method: event ? 'PUT' : 'POST',
			body: {
				...state,
				startDT: toUtc(state.startDT),
				endDT: toUtc(state.endDT),
			},
			message: event ? 'Event updated' : 'Event created',
			redirect: '/',
		});
</script>

<template>
	<!-- a transform would overwrite the local times in state with UTC -->
	<UForm
		:schema="eventSchema"
		:state="state"
		:transform="false"
		class="max-w-md space-y-4"
		@submit="onSubmit"
	>
		<UFormField label="Title" name="title" required>
			<UInput v-model="state.title" class="w-full" autofocus />
		</UFormField>

		<UFormField label="Calendar" name="calendarId" required>
			<USelect
				v-model="state.calendarId"
				:items="calendarItems"
				placeholder="Choose a calendar"
				class="w-full"
			/>
			<template v-if="status === 'success' && !calendarItems.length" #help>
				There are no calendars yet.
				<ULink to="/calendars/new" class="underline">Create one first</ULink>
				.
			</template>
		</UFormField>

		<UFormField label="Start" name="startDT" required>
			<UInput v-model="state.startDT" type="datetime-local" class="w-full" />
		</UFormField>

		<UFormField label="End" name="endDT" required>
			<UInput v-model="state.endDT" type="datetime-local" class="w-full" />
		</UFormField>

		<div class="flex gap-2">
			<UButton type="submit" :loading="saving">Save</UButton>
			<UButton to="/" color="neutral" variant="ghost">Cancel</UButton>
		</div>
	</UForm>
</template>
