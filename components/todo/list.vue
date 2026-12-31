<script setup lang="ts">
	import type { Task } from '#shared/types';
	import { DateTime, type DurationUnit } from 'luxon';

	const { api } = defineProps<{
		api: string;
	}>();

	const priorityBorderColors = [
		'border-white',
		'border-[#5a91b5]',
		'border-[#4cc96f]',
		'border-[#f3b90a]',
		'border-[#be4c2c]',
		'border-[#b9192e]',
	];

	const { data, execute } = await useFetch<Task[]>(`/api/tasks/${api}`, {
		default: () => [],
	});
	const tasks = computed(() =>
		data.value.map((task) => ({
			...task,
			dueDate: DateTime.fromSQL(task.datetime, { zone: 'utc' }),
		}))
	);

	function timeToRead(date: DateTime): string {
		const now = DateTime.now();
		const isFuture = date > now;

		const units: DurationUnit[] = [
			'years',
			'months',
			'days',
			'hours',
			'minutes',
		];
		const diff = isFuture ? date.diff(now, units) : now.diff(date, units);

		for (let index = 0; index < units.length; index++) {
			const unit = units[index];
			const amount = Math.floor(diff.get(unit));
			if (amount > 0) {
				return `${isFuture ? 'Due in' : 'Overdue'} ${amount} ${unit.slice(0, -1)}${amount > 1 ? 's' : ''}`;
			}
		}

		return isFuture ? 'Due now' : 'Seconds ago';
	}

	const { on } = useSocket();
	onMounted(() => on('task', () => execute()));
</script>

<template>
	<div class="p-2">
		<template v-if="tasks && tasks.length > 0">
			<UCard
				v-for="{ id, title, dueDate, priority } in tasks"
				:key="id"
				:variant="'outline'"
				class="m-2 cursor-pointer"
				:ui="{
					root: `border ${priorityBorderColors[priority]}`,
				}"
				@click="navigateTo(`/tasks/${id}`)"
			>
				<template #default>
					<div class="flex place-content-between gap-5">
						<div>
							{{ title }}
						</div>
						<div>
							{{ timeToRead(dueDate) }}
						</div>
					</div>
				</template>
			</UCard>
		</template>
		<div v-else class="mt-6 text-center">Nothing to do yet.</div>
	</div>
</template>
