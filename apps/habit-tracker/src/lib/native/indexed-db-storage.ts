import type { StateStorage } from 'zustand/middleware';

let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('habit-tracker-device', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
    request.onblocked = () => {
      database = undefined;
      reject(new Error('Device storage is busy. Close other app windows and retry.'));
    };
  });
  return database;
}

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('state', mode);
    const request = run(tx.objectStore('state'));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Could not save device data.'));
  });
}

/** Acknowledges writes only after the IndexedDB transaction commits. */
export const indexedDbStorage: StateStorage = {
  async getItem(key) {
    const value: unknown = await transaction('readonly', (store) => store.get(key));
    if (value === undefined) return null;
    if (typeof value !== 'string') throw new Error('Saved device data is unreadable.');
    return value;
  },
  async setItem(key, value) {
    await transaction('readwrite', (store) => store.put(value, key));
  },
  async removeItem(key) {
    await transaction('readwrite', (store) => store.delete(key));
  },
};
