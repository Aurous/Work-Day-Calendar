<script setup lang="ts">
	import type { Calendar } from '#shared/types';

	const { params } = useRoute();
	const { data, error } = await useFetch<Calendar>(
		`/api/calendars/${params.id}`
	);
	if (error.value) {
		throw createError({
			statusCode: error.value.statusCode,
			statusMessage: error.value.statusMessage,
			fatal: true,
		});
	}
</script>

<template>
	<div class="h-dvh">
		<div class="h-1/8 border-b p-6 text-5xl">Edit calendar</div>
		<div class="p-6">
			<CalendarForm v-if="data" :calendar="data" />
		</div>
	</div>
</template>
