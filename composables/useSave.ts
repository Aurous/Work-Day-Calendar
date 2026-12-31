interface SaveOptions {
	url: string;
	method: 'POST' | 'PUT';
	body: Record<string, unknown>;
	message: string;
	redirect: string;
}

/** Sends a form to the API, reports the result in a toast, then redirects. */
export function useSave() {
	const toast = useToast();
	const saving = ref(false);

	async function save({ url, method, body, message, redirect }: SaveOptions) {
		saving.value = true;
		try {
			await $fetch<unknown>(url, { method, body });
			toast.add({ title: message, color: 'success' });
			await navigateTo(redirect);
		} catch (error) {
			const { statusMessage } = error as { statusMessage?: string };
			toast.add({
				title: 'Could not save',
				description: statusMessage || 'Please try again.',
				color: 'error',
			});
		} finally {
			saving.value = false;
		}
	}

	return { saving, save };
}
