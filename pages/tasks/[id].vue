<script setup lang="ts">
	import type { Task } from '#shared/types';

	const { params } = useRoute();
	const { data, error } = await useFetch<Task>(`/api/tasks/${params.id}`);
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
		<div class="h-1/8 border-b p-6 text-5xl">Edit task</div>
		<div class="p-6">
			<!-- dates are shown in the browser's time zone, which the server lacks -->
			<ClientOnly><TodoForm v-if="data" :task="data" /></ClientOnly>
		</div>
	</div>
</template>
