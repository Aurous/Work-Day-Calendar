<script setup lang="ts">
	import { NuxtTime } from '#components';
	import type { Task } from '#shared/types';

	type Cell = { row: { original: Task } };

	const headers = [
		{
			accessorKey: 'id',
			header: 'Id',
			sortable: true,
			width: '3/10',
		},
		{
			accessorKey: 'title',
			header: 'Title',
			sortable: true,
			width: '3/10',
		},
		{
			accessorKey: 'isCompleted',
			header: 'Completed',
			sortable: true,
			cell: ({ row }: Cell) => (row.original.isCompleted ? 'Yes' : 'No'),
			width: '1/10',
		},
		{
			accessorKey: 'priority',
			header: 'Priority',
			sortable: true,
			width: '1/10',
		},
		{
			accessorKey: 'datetime',
			header: 'Due Date',
			sortable: true,
			// stored in UTC, shown in the browser's time zone
			cell: ({ row }: Cell) =>
				h(NuxtTime, {
					datetime: `${row.original.datetime.replace(' ', 'T')}Z`,
					dateStyle: 'medium',
					timeStyle: 'short',
				}),
			width: '2/10',
		},
	];
</script>

<template>
	<div class="h-dvh">
		<div class="h-1/8 border-b p-6 text-5xl">Tasks</div>
		<div class="h-7/8">
			<div class="h-full w-full p-6">
				<TableView :headers="headers" api="tasks" />
			</div>
		</div>
	</div>
</template>
