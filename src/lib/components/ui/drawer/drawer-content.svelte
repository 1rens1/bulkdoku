<script lang="ts">
	import { Drawer as DrawerPrimitive } from 'vaul-svelte';
	import { cn } from '#lib/utils.js';
	import type { WithoutChildrenOrChild } from '#lib/utils.js';
	import DrawerOverlay from './drawer-overlay.svelte';
	import DrawerPortal from './drawer-portal.svelte';
	import type { ComponentProps } from 'svelte';
	import { createOverlayStackId } from '#lib/overlay-stack.js';

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		showHandle = true,
		children,
		...restProps
	}: DrawerPrimitive.ContentProps & {
		showHandle?: boolean;
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DrawerPortal>>;
	} = $props();
	const overlayStackId = createOverlayStackId();
</script>

<DrawerPortal {...portalProps}>
	<DrawerOverlay stackId={overlayStackId} />
	<DrawerPrimitive.Content
		bind:ref
		data-slot="drawer-content"
		data-overlay-stack-id={overlayStackId}
		class={cn(
			'group/drawer-content fixed z-50 flex h-auto flex-col border-t border-border bg-popover p-4 text-sm text-popover-foreground shadow-md data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80vh] data-[vaul-drawer-direction=bottom]:rounded-t-2xl data-[vaul-drawer-direction=bottom]:rounded-b-none data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:inset-s-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:rounded-r-2xl data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:inset-e-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:rounded-l-2xl data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh] data-[vaul-drawer-direction=top]:rounded-t-none data-[vaul-drawer-direction=top]:rounded-b-2xl data-[vaul-drawer-direction=left]:sm:max-w-sm data-[vaul-drawer-direction=right]:sm:max-w-sm',
			className
		)}
		{...restProps}
	>
		{#if showHandle}
			<div
				data-slot="drawer-handle"
				class="mx-auto mt-4 hidden h-1.5 w-25 shrink-0 rounded-full bg-muted group-data-[vaul-drawer-direction=bottom]/drawer-content:block"
			></div>
		{/if}
		{@render children?.()}
	</DrawerPrimitive.Content>
</DrawerPortal>
