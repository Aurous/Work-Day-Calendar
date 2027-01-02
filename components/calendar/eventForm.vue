<script setup lang="ts">
	import { eventSchema } from '#shared/schemas';
	import type { Calendar, CalendarEvent } from '#shared/types';
	import { DateTime } from 'luxon';

	const { event } = defineProps<{ event?: CalendarEvent }>();

	// the API returns at most 100 calendars at a time
	const { data: calendars, status } = useAsyncData(
		'all-calendars',
		async () => {
			const all: Calendar[] = [];
			let lastPage = 1;
			for (let currentPage = 1; currentPage <= lastPage; currentPage++) {
				const page = await $fetch<{
					data: Calendar[];
					pagination: { lastPage: number };
				}>('/api/calendars', {
					query: { orderBy: 'name', perPage: 100, currentPage },
				});
				all.push(...page.data);
				lastPage = page.pagination.lastPage;
			}
			return all;
		}
	);
	const calendarItems = computed(
		() =>
			calendars.value?.map(({ id, name }) => ({
				label: name,
				value: id,
			})) ?? []
	);

	// the API stores UTC, the form shows the user's local time
	const nextHour = DateTime.local().plus({ hours: 1 }).startOf('hour');
	const state = reactive({
		title: event?.title ?? '',
		calendarId: event?.calendarId ?? undefined,
		startDT: toInputTime(event?.startDT ?? nextHour),
		endDT: toInputTime(event?.endDT ?? nextHour.plus({ hours: 1 })),
	});

	const { saving, save } = useSave();

	const onSubmit = () =>
		save({
			url: event ? `/api/events/${event.id}` : '/api/events',
			method: event ? 'PUT' : 'POST',
			body: {
				...state,
				startDT: fromInputTime(state.startDT, event?.startDT),
				endDT: fromInputTime(state.endDT, event?.endDT),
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
			<template v-if="status === 'error'" #help>
				The calendars could not be loaded. Reload the page to try again.
			</template>
			<template v-else-if="status === 'success' && !calendarItems.length" #help>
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
