<template>
	<div class="h-dvh">
		<div class="h-1/8 border-b p-6 text-5xl">New event</div>
		<div class="p-6">
			<!-- dates are shown in the browser's time zone, which the server lacks -->
			<ClientOnly><CalendarEventForm /></ClientOnly>
		</div>
	</div>
</template>
