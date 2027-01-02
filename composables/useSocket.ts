import type { Socket } from 'socket.io-client';

/** Subscribes to server events and unsubscribes when the component unmounts. */
export function useSocket() {
	// only provided in the browser, see plugins/socket.client.ts
	const socket = useNuxtApp().$socket as Socket | undefined;
	const listeners: Array<[string, () => void]> = [];

	onUnmounted(() =>
		listeners.forEach(([event, callback]) => socket?.off(event, callback))
	);

	return {
		/**
		 * Runs the callback on every event, and whenever the connection is made,
		 * since events sent while it was down are lost.
		 */
		on: (event: string, callback: () => void) => {
			for (const name of [event, 'connect']) {
				socket?.on(name, callback);
				listeners.push([name, callback]);
			}
		},
	};
}
