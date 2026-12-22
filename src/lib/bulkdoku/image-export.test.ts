import { expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { createZip } from './image-export';

it('preserves filenames, order and bytes across a thousand image entries', async () => {
	const pages = Array.from({ length: 1000 }, (_, index) => index + 1);
	const zip = await createZip(pages, (page) =>
		Promise.resolve({
			name: page === 1 ? 'first.png' : `page-${page}.svg`,
			blob:
				page === 1
					? new Blob([Uint8Array.of(137, 80, 78, 71)], { type: 'image/png' })
					: new Blob([`<svg>${page}</svg>`], { type: 'image/svg+xml' })
		})
	);
	const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
	expect(Object.keys(files)).toHaveLength(1000);
	expect(Object.keys(files).at(-1)).toBe('page-1000.svg');
	expect([...files['first.png']]).toEqual([137, 80, 78, 71]);
	expect(strFromU8(files['page-1000.svg'])).toBe('<svg>1000</svg>');
});
