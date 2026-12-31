import type { Socket } from 'socket.io-client';

type Listener = (data: unknown) => void;

/** Subscribes to server events and unsubscribes when the component unmounts. */
export function useSocket() {
	// only provided in the browser, see plugins/socket.client.ts
	const socket = useNuxtApp().$socket as Socket | undefined;
	const listeners: Array<[string, Listener]> = [];

	onUnmounted(() =>
		listeners.forEach(([event, callback]) => socket?.off(event, callback))
	);

	return {
		on: (event: string, callback: Listener) => {
			socket?.on(event, callback);
			listeners.push([event, callback]);
		},
	};
}
