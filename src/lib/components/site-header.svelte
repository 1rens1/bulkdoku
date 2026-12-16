<script lang="ts">
	import Logotype from '#lib/components/brand/logotype.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { resolve } from '$app/paths';
</script>

<header class="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-sm">
	<div class="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
		<a
			href={resolve('/')}
			class="flex items-center rounded-full text-foreground"
			aria-label="bulkdoku home"
		>
			<Logotype class="h-5 w-auto sm:h-6" />
		</a>
		<ThemeToggle />
	</div>
</header>
