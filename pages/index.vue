<script setup lang="ts"></script>

<template>
	<div
		class="grid h-dvh w-full grid-cols-1 grid-rows-[auto_1fr_auto] gap-2 p-2 md:grid-cols-5 md:grid-rows-5"
	>
		<!-- both use the browser's time zone, which the server lacks -->
		<ClientOnly>
			<CalendarDate class="md:col-span-2 md:col-start-1 md:row-start-1" />
		</ClientOnly>
		<TodoView
			class="md:col-span-2 md:col-start-1 md:row-span-4 md:row-start-2"
		/>
		<ClientOnly>
			<CalendarSchedule
				class="border-t md:col-span-3 md:col-start-3 md:row-span-5 md:row-start-1 md:border-t-0 md:border-l"
			/>
		</ClientOnly>
	</div>
</template>
