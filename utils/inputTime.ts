import { DateTime } from 'luxon';

// the value format of <input type="datetime-local">
const INPUT_FORMAT = "yyyy-MM-dd'T'HH:mm";

/** Formats a time for a datetime-local input, in the user's time zone. */
export function toInputTime(time: DateTime | string) {
	// the API returns UTC, as ISO 8601 or as "yyyy-MM-dd HH:mm:ss"
	const date =
		typeof time === 'string'
			? DateTime.fromISO(time.replace(' ', 'T'), { zone: 'utc' })
			: time;
	return date.toLocal().toFormat(INPUT_FORMAT);
}

/**
 * Converts the value of a datetime-local input to UTC. The input has no
 * seconds, so a time that was not edited is returned as it was.
 */
export function fromInputTime(value: string, original?: string) {
	if (original && value === toInputTime(original)) return original;
	return DateTime.fromISO(value).toUTC().toISO();
}
