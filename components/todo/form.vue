<script setup lang="ts">
	import { taskCreateSchema } from '#shared/schemas';
	import type { Task } from '#shared/types';
	import { DateTime } from 'luxon';

	const { task } = defineProps<{ task?: Task }>();

	// matches the value format of <input type="datetime-local">
	const inputFormat = "yyyy-MM-dd'T'HH:mm";

	const priorities = [
		{ label: '0 - None', value: 0 },
		{ label: '1 - Lowest', value: 1 },
		{ label: '2 - Low', value: 2 },
		{ label: '3 - Medium', value: 3 },
		{ label: '4 - High', value: 4 },
		{ label: '5 - Urgent', value: 5 },
	];

	// the API stores UTC, the form shows the user's local time
	const state = reactive({
		title: task?.title ?? '',
		priority: task?.priority ?? 3,
		datetime: (task
			? DateTime.fromSQL(task.datetime, { zone: 'utc' }).toLocal()
			: DateTime.local().plus({ days: 1 }).startOf('hour')
		).toFormat(inputFormat),
		isCompleted: Boolean(task?.isCompleted),
	});

	const { saving, save } = useSave();

	const onSubmit = () =>
		save({
			url: task ? `/api/tasks/${task.id}` : '/api/tasks',
			method: task ? 'PUT' : 'POST',
			body: {
				...state,
				datetime: DateTime.fromISO(state.datetime).toUTC().toISO(),
			},
			message: task ? 'Task updated' : 'Task created',
			redirect: '/tasks',
		});
</script>

<template>
	<!-- a transform would overwrite the local time in state with UTC -->
	<UForm
		:schema="taskCreateSchema"
		:state="state"
		:transform="false"
		class="max-w-md space-y-4"
		@submit="onSubmit"
	>
		<UFormField label="Title" name="title" required>
			<UInput v-model="state.title" class="w-full" autofocus />
		</UFormField>

		<UFormField label="Priority" name="priority" required>
			<USelect v-model="state.priority" :items="priorities" class="w-full" />
		</UFormField>

		<UFormField label="Due" name="datetime" required>
			<UInput v-model="state.datetime" type="datetime-local" class="w-full" />
		</UFormField>

		<UFormField name="isCompleted">
			<UCheckbox v-model="state.isCompleted" label="Completed" />
		</UFormField>

		<div class="flex gap-2">
			<UButton type="submit" :loading="saving">Save</UButton>
			<UButton to="/tasks" color="neutral" variant="ghost">Cancel</UButton>
		</div>
	</UForm>
</template>
