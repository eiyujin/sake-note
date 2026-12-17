import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  openDb, putDrink, getDrink, listDrinks, deleteDrink,
  putTasting, getTasting, listTastings, deleteTasting,
  getAllData, getMeta, setMeta,
} from '../js/db.js';
import { createDrink, createTasting } from '../js/model.js';

let n = 0;
const freshDb = () => openDb(`test-${n++}`);

test('drink put/get round trip', async () => {
  const db = await freshDb();
  const d = createDrink({ category: 'sake', name: '獺祭' });
  await putDrink(db, d);
  assert.deepEqual(await getDrink(db, d.id), d);
  assert.equal(await getDrink(db, 'missing'), undefined);
});

test('listDrinks returns only the requested category', async () => {
  const db = await freshDb();
  await putDrink(db, createDrink({ category: 'sake', name: 'a' }));
  await putDrink(db, createDrink({ category: 'beer', name: 'b' }));
  await putDrink(db, createDrink({ category: 'beer', name: 'c' }));
  const beers = await listDrinks(db, 'beer');
  assert.deepEqual(beers.map((d) => d.name).sort(), ['b', 'c']);
});

test('tasting put/get/list/delete', async () => {
  const db = await freshDb();
  const t = createTasting({ drinkId: 'd1', rating: 3 });
  await putTasting(db, t);
  assert.deepEqual(await getTasting(db, t.id), t);
  assert.equal((await listTastings(db, 'd1')).length, 1);
  await deleteTasting(db, t.id);
  assert.equal((await listTastings(db, 'd1')).length, 0);
});

test('deleteDrink also deletes its tastings but not other drinks\' tastings', async () => {
  const db = await freshDb();
  const d1 = createDrink({ category: 'sake', name: 'a' });
  const d2 = createDrink({ category: 'sake', name: 'b' });
  await putDrink(db, d1);
  await putDrink(db, d2);
  await putTasting(db, createTasting({ drinkId: d1.id, rating: 3 }));
  await putTasting(db, createTasting({ drinkId: d1.id, rating: 4 }));
  await putTasting(db, createTasting({ drinkId: d2.id, rating: 5 }));
  await deleteDrink(db, d1.id);
  assert.equal(await getDrink(db, d1.id), undefined);
  assert.equal((await listTastings(db, d1.id)).length, 0);
  assert.equal((await listTastings(db, d2.id)).length, 1);
});

test('getAllData returns every drink and tasting', async () => {
  const db = await freshDb();
  const d = createDrink({ category: 'wine', name: 'w' });
  await putDrink(db, d);
  await putTasting(db, createTasting({ drinkId: d.id, rating: 2 }));
  const all = await getAllData(db);
  assert.equal(all.drinks.length, 1);
  assert.equal(all.tastings.length, 1);
});

test('meta set/get', async () => {
  const db = await freshDb();
  assert.equal(await getMeta(db, 'lastBackupAt'), undefined);
  await setMeta(db, 'lastBackupAt', 123);
  assert.equal(await getMeta(db, 'lastBackupAt'), 123);
});
