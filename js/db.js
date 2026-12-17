// IndexedDB（外部ライブラリなし）
const VERSION = 1;

export function openDb(name = 'osake-log') {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('drinks', { keyPath: 'id' }).createIndex('category', 'category');
      db.createObjectStore('tastings', { keyPath: 'id' }).createIndex('drinkId', 'drinkId');
      db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const done = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

const result = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

function read(db, store, fn) {
  return result(fn(db.transaction(store).objectStore(store)));
}

async function write(db, store, fn) {
  const tx = db.transaction(store, 'readwrite');
  fn(tx.objectStore(store));
  await done(tx);
}

export const putDrink = (db, drink) => write(db, 'drinks', (s) => s.put(drink));
export const getDrink = (db, id) => read(db, 'drinks', (s) => s.get(id));
export const listDrinks = (db, category) =>
  read(db, 'drinks', (s) => s.index('category').getAll(category));

export async function deleteDrink(db, id) {
  const tx = db.transaction(['drinks', 'tastings'], 'readwrite');
  tx.objectStore('drinks').delete(id);
  const tastings = tx.objectStore('tastings');
  const keysReq = tastings.index('drinkId').getAllKeys(id);
  keysReq.onsuccess = () => keysReq.result.forEach((key) => tastings.delete(key));
  await done(tx);
}

export const putTasting = (db, tasting) => write(db, 'tastings', (s) => s.put(tasting));
export const getTasting = (db, id) => read(db, 'tastings', (s) => s.get(id));
export const listTastings = (db, drinkId) =>
  read(db, 'tastings', (s) => s.index('drinkId').getAll(drinkId));
export const deleteTasting = (db, id) => write(db, 'tastings', (s) => s.delete(id));

export async function getAllData(db) {
  const [drinks, tastings] = await Promise.all([
    read(db, 'drinks', (s) => s.getAll()),
    read(db, 'tastings', (s) => s.getAll()),
  ]);
  return { drinks, tastings };
}

export const getMeta = (db, key) => read(db, 'meta', (s) => s.get(key));
export const setMeta = (db, key, value) => write(db, 'meta', (s) => s.put(value, key));
