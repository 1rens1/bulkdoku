import type { PuzzleBook } from './types';

export interface CompletedBook {
	book: PuzzleBook;
	pdf: Blob;
}

const storeName = 'books';
type StoredBook = CompletedBook & { completedAt?: number };

const latestKey = 'latest';

function openBookDatabase(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		let blocked = false;
		const request = indexedDB.open('bulkdoku', 1);
		request.onupgradeneeded = () => request.result.createObjectStore(storeName);
		request.onerror = () => reject(request.error ?? new Error());
		request.onblocked = () => {
			blocked = true;
			reject(new DOMException(undefined, 'InvalidStateError'));
		};
		request.onsuccess = () => {
			const database = request.result;
			database.onversionchange = () => database.close();
			if (blocked) database.close();
			else resolve(database);
		};
	});
}

export async function readLatestBook(): Promise<CompletedBook | undefined> {
	const database = await openBookDatabase();
	try {
		return await new Promise((resolve, reject) => {
			const transaction = database.transaction(storeName);
			const request = transaction.objectStore(storeName).get(latestKey);
			transaction.oncomplete = () => resolve(request.result as StoredBook | undefined);
			transaction.onabort = () => reject(transaction.error ?? new Error());
		});
	} finally {
		database.close();
	}
}

export async function saveLatestBook(book: CompletedBook, completedAt: number): Promise<void> {
	const database = await openBookDatabase();
	try {
		await new Promise<void>((resolve, reject) => {
			const transaction = database.transaction(storeName, 'readwrite');
			const store = transaction.objectStore(storeName);
			const request = store.get(latestKey);
			request.onsuccess = () => {
				const previous = request.result as StoredBook | undefined;
				const previousTime = previous?.completedAt ?? Date.parse(previous?.book.createdAt ?? '');
				if (previousTime > completedAt) return;
				try {
					store.put({ ...book, completedAt }, latestKey);
				} catch (error) {
					reject(error instanceof Error ? error : new Error());
					transaction.abort();
				}
			};
			transaction.oncomplete = () => resolve();
			transaction.onabort = () => reject(transaction.error ?? new Error());
		});
	} finally {
		database.close();
	}
}
