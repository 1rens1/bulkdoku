let nextOverlayStackId = 0;
const openOverlayStackIds: string[] = [];

export function createOverlayStackId() {
	return `overlay-${nextOverlayStackId++}`;
}

export function restackOverlays(openedIds: string[] = []) {
	const layers = [...document.querySelectorAll<HTMLElement>('[data-overlay-stack-id]')];
	const groups = new Map<string, HTMLElement[]>();
	for (const layer of layers) {
		const id = layer.dataset.overlayStackId;
		if (!id) continue;
		groups.set(id, [...(groups.get(id) ?? []), layer]);
	}

	for (const id of openedIds) {
		if (groups.has(id)) {
			const content = groups.get(id)?.find((layer) => layer.dataset.slot?.endsWith('content'));
			if (content?.dataset.state === 'open') {
				const currentIndex = openOverlayStackIds.indexOf(id);
				if (currentIndex !== -1) openOverlayStackIds.splice(currentIndex, 1);
				openOverlayStackIds.push(id);
			}
		}
	}

	for (let index = openOverlayStackIds.length - 1; index >= 0; index--) {
		const id = openOverlayStackIds[index];
		const content = groups.get(id)?.find((layer) => layer.dataset.slot?.endsWith('content'));
		if (!content || content.dataset.state !== 'open') openOverlayStackIds.splice(index, 1);
	}

	for (const [id, group] of groups) {
		const content = group.find((layer) => layer.dataset.slot?.endsWith('content'));
		if (content?.dataset.state === 'open' && !openOverlayStackIds.includes(id)) {
			openOverlayStackIds.push(id);
		}
	}

	openOverlayStackIds.forEach((id, index) => {
		for (const layer of groups.get(id) ?? []) {
			layer.style.zIndex = String(
				1000 + index * 2 + (layer.dataset.slot?.endsWith('content') ? 1 : 0)
			);
		}
	});
}
