<script lang="ts">
	import { version } from '$app/env';
</script>

<span
	class="pointer-events-none absolute top-2 right-2 z-50 text-[9px] leading-none font-medium text-white opacity-60 mix-blend-difference"
	aria-label="Version {version}"
>
	v{version}
</span>
