import { DateTime } from 'luxon';

/** The current time, updated when a new day or hour begins. */
export function useNow(unit: 'day' | 'hour') {
	const now = shallowRef(DateTime.local());
	let timer: ReturnType<typeof setInterval>;

	onMounted(() => {
		// checked often, since timers stop while the computer sleeps
		timer = setInterval(() => {
			const current = DateTime.local();
			if (!current.hasSame(now.value, unit)) now.value = current;
		}, 5000);
	});
	onUnmounted(() => clearInterval(timer));

	return now;
}
