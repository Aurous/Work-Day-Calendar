<script setup lang="ts">
	import { calendarSchema } from '#shared/schemas';
	import type { Calendar } from '#shared/types';

	const { calendar } = defineProps<{ calendar?: Calendar }>();

	const state = reactive({
		name: calendar?.name ?? '',
		color: calendar?.color ?? '#2563eb',
	});

	const { saving, save } = useSave();

	const onSubmit = () =>
		save({
			url: calendar ? `/api/calendars/${calendar.id}` : '/api/calendars',
			method: calendar ? 'PUT' : 'POST',
			body: state,
			message: calendar ? 'Calendar updated' : 'Calendar created',
			redirect: '/calendars',
		});
</script>

<template>
	<UForm
		:schema="calendarSchema"
		:state="state"
		class="max-w-md space-y-4"
		@submit="onSubmit"
	>
		<UFormField label="Name" name="name" required>
			<UInput v-model="state.name" class="w-full" autofocus />
		</UFormField>

		<UFormField label="Color" name="color" required>
			<UInput v-model="state.color" type="color" class="w-20" />
		</UFormField>

		<div class="flex gap-2">
			<UButton type="submit" :loading="saving">Save</UButton>
			<UButton to="/calendars" color="neutral" variant="ghost">Cancel</UButton>
		</div>
	</UForm>
</template>
