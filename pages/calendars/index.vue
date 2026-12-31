<script setup lang="ts">
	const headers = [
		{
			accessorKey: 'id',
			header: 'Id',
			sortable: true,
		},
		{
			accessorKey: 'name',
			header: 'Name',
			sortable: true,
		},
		{
			accessorKey: 'color',
			header: 'Color',
			sortable: false,
		},
	];
</script>

<template>
	<div class="h-dvh">
		<div class="h-1/8 border-b p-6 text-5xl">Calendars</div>
		<div class="h-7/8">
			<div class="h-full w-full p-6">
				<TableView :headers="headers" api="calendars" />
			</div>
		</div>
	</div>
</template>
