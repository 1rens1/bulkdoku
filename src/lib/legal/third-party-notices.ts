import ofl from './licenses/ofl.txt?raw';
import mit from './licenses/mit.txt?raw';
import isc from './licenses/isc.txt?raw';
import apache from './licenses/apache.txt?raw';
import cc0 from './licenses/cc0.txt?raw';

const licenses = {
	'OFL-1.1': ofl,
	MIT: mit,
	ISC: isc,
	'Apache-2.0': apache,
	'CC0-1.0': cc0
} as const;

type LicenseId = keyof typeof licenses;
type Notice = {
	name: string;
	version: string;
	license: LicenseId;
	copyright: string;
	source?: string;
};

const entries: Notice[] = [
	{
		name: '@fontsource-variable/nunito-sans',
		version: '5.3.1',
		license: 'OFL-1.1',
		copyright:
			'Copyright 2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans) NunitoSans-Italic[YTLC,opsz,wdth,wght].ttf: Copyright 2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans)'
	},
	{
		name: '@fontsource/comic-neue',
		version: '5.3.1',
		license: 'OFL-1.1',
		copyright:
			'Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-LightItalic.ttf: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-Regular.ttf: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-Italic.ttf: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-Bold.ttf: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-BoldItalic.ttf: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue)'
	},
	{
		name: '@fontsource/ibm-plex-mono',
		version: '5.3.2',
		license: 'OFL-1.1',
		copyright:
			'Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-ThinItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-ExtraLight.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-ExtraLightItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-Light.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-LightItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-Regular.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-Italic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-Medium.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-MediumItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-SemiBold.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-SemiBoldItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-Bold.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-BoldItalic.ttf: Copyright 2017 IBM Corp. All rights reserved.'
	},
	{
		name: '@fontsource/source-serif-4',
		version: '5.3.2',
		license: 'OFL-1.1',
		copyright: 'Google Inc.'
	},
	{
		name: '@iconify-icons/circle-flags',
		version: '2.0.5',
		license: 'MIT',
		copyright: 'Circle Flags contributors',
		source: 'https://github.com/HatScripts/circle-flags/blob/gh-pages/LICENSE'
	},
	{
		name: '@iconify-icons/simple-icons',
		version: '2.0.14',
		license: 'CC0-1.0',
		copyright: 'Simple Icons contributors',
		source: 'https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md'
	},
	{
		name: '@iconify/svelte',
		version: '5.2.5',
		license: 'MIT',
		copyright: 'Copyright (c) 2020-PRESENT Vjacheslav Trushkin'
	},
	{
		name: '@number-flow/svelte',
		version: '0.4.2',
		license: 'MIT',
		copyright: 'Copyright (c) 2024 Maxwell Barvian'
	},
	{
		name: '@sentry/browser',
		version: '11.29.0',
		license: 'MIT',
		copyright: 'Copyright (c) 2019 Functional Software, Inc. dba Sentry'
	},
	{
		name: 'fflate',
		version: '0.8.4',
		license: 'MIT',
		copyright: 'Copyright (c) 2026 Arjun Barrett'
	},
	{
		name: 'fontkit',
		version: '3.1.1',
		license: 'MIT',
		copyright: 'Copyright (c) 2014-present Devon Govett'
	},
	{
		name: 'svelte',
		version: '5.60.2',
		license: 'MIT',
		copyright:
			'Copyright (c) 2016-2026 [Svelte Contributors](https://github.com/sveltejs/svelte/graphs/contributors)'
	},
	{
		name: '@sveltejs/kit',
		version: '3.5.2',
		license: 'MIT',
		copyright:
			'Copyright (c) 2020 [these people](https://github.com/sveltejs/kit/graphs/contributors)'
	},
	{
		name: 'bits-ui',
		version: '2.24.0',
		license: 'MIT',
		copyright: 'Copyright (c) 2023 Hunter Johnston'
	},
	{
		name: '@floating-ui/core',
		version: '1.8.0',
		license: 'MIT',
		copyright: 'Copyright (c) 2021-present Floating UI contributors'
	},
	{
		name: '@floating-ui/dom',
		version: '1.8.0',
		license: 'MIT',
		copyright: 'Copyright (c) 2021-present Floating UI contributors'
	},
	{
		name: '@floating-ui/utils',
		version: '0.2.12',
		license: 'MIT',
		copyright: 'Copyright (c) 2021-present Floating UI contributors'
	},
	{
		name: 'mode-watcher',
		version: '1.1.0',
		license: 'MIT',
		copyright: 'Copyright (c) 2024 Hunter Johnston <https://github.com/huntabyte>'
	},
	{ name: 'cn', version: '0.5.2', license: 'MIT', copyright: 'Copyright (c) 2026 shadcn' },
	{
		name: 'runed',
		version: '0.35.1',
		license: 'MIT',
		copyright: 'Copyright (c) 2024 Hunter Johnston <https://github.com/huntabyte>'
	},
	{
		name: 'vaul-svelte',
		version: '1.0.0-next.7',
		license: 'MIT',
		copyright: 'Copyright (c) 2023 Hunter Johnston'
	},
	{
		name: 'svelte-sonner',
		version: '1.2.3',
		license: 'MIT',
		copyright: 'Copyright (c) 2024 Robert Soriano'
	},
	{
		name: 'svelte-toolbelt',
		version: '0.10.7',
		license: 'MIT',
		copyright: 'Copyright (c) 2024 Hunter Johnston <https://github.com/huntabyte>'
	},
	{
		name: 'tailwind-variants',
		version: '3.3.1',
		license: 'MIT',
		copyright: 'Copyright (c) 2020 Tailwid Variants'
	},
	{
		name: '@lucide/svelte',
		version: '1.89.0',
		license: 'ISC',
		copyright: 'Copyright (c) 2026 Lucide Icons and Contributors'
	},
	{
		name: '@iconify-icons/mdi',
		version: '2.0.0',
		license: 'Apache-2.0',
		copyright: 'Material Design Icons contributors',
		source: 'https://github.com/Templarian/MaterialDesign/blob/master/LICENSE'
	}
];

export const thirdPartyNotices = entries.map((entry) => ({
	...entry,
	licenseText: licenses[entry.license]
}));
