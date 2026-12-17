import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serializeBackup, parseBackup, mergeBackup, needsBackupReminder, backupFile } from '../js/backup.js';
import { openDb, putDrink, putTasting, getAllData } from '../js/db.js';
import { createDrink, createTasting } from '../js/model.js';

const DAY = 24 * 60 * 60 * 1000;
let n = 0;
const freshDb = () => openDb(`backup-${n++}`);

function sample() {
  const d1 = createDrink({ category: 'sake', name: 'a' });
  const d2 = createDrink({ category: 'beer', name: 'b' });
  const t1 = createTasting({ drinkId: d1.id, rating: 4 });
  const t2 = createTasting({ drinkId: d2.id, rating: 2 });
  return { drinks: [d1, d2], tastings: [t1, t2] };
}

test('serialize then parse round-trips drinks and tastings', async () => {
  const data = sample();
  const parsed = parseBackup(await serializeBackup(data));
  assert.deepEqual(parsed, data);
});

test('serialize writes the app marker and version', async () => {
  const json = JSON.parse(await serializeBackup(sample()));
  assert.equal(json.app, 'osake-log');
  assert.equal(json.version, 1);
  assert.equal(typeof json.exportedAt, 'number');
});

test('photo blobs survive the round trip', async () => {
  const data = sample();
  data.tastings[0].photo = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
  const parsed = parseBackup(await serializeBackup(data));
  const photo = parsed.tastings[0].photo;
  assert.equal(photo.type, 'image/jpeg');
  assert.deepEqual([...new Uint8Array(await photo.arrayBuffer())], [1, 2, 3]);
});

test('parseBackup rejects other files and broken JSON', () => {
  assert.throws(() => parseBackup('{"app":"other","version":1}'));
  assert.throws(() => parseBackup('壊れた'));
  assert.throws(() => parseBackup('{"app":"osake-log","version":99,"drinks":[],"tastings":[]}'));
});

test('merging the same backup twice adds nothing the second time', async () => {
  const db = await freshDb();
  const parsed = parseBackup(await serializeBackup(sample()));
  const first = await mergeBackup(db, parsed);
  assert.deepEqual(first, { addedDrinks: 2, addedTastings: 2, skipped: 0 });
  const second = await mergeBackup(db, parsed);
  assert.deepEqual(second, { addedDrinks: 0, addedTastings: 0, skipped: 4 });
  const all = await getAllData(db);
  assert.equal(all.drinks.length, 2);
  assert.equal(all.tastings.length, 2);
});

test('merging a partly overlapping backup adds only new records and keeps links', async () => {
  const db = await freshDb();
  const data = sample();
  await putDrink(db, data.drinks[0]);
  await putTasting(db, data.tastings[0]);
  const extra = createTasting({ drinkId: data.drinks[0].id, rating: 5 });
  const backup = { drinks: data.drinks, tastings: [...data.tastings, extra] };
  const res = await mergeBackup(db, parseBackup(await serializeBackup(backup)));
  assert.deepEqual(res, { addedDrinks: 1, addedTastings: 2, skipped: 2 });
  const all = await getAllData(db);
  const ids = new Set(all.drinks.map((d) => d.id));
  assert.ok(all.tastings.every((t) => ids.has(t.drinkId)));
  assert.equal(all.tastings.length, 3);
});

test('backupFile makes a text/plain .txt file that Android share accepts', async () => {
  const file = backupFile('{"app":"osake-log"}', new Date(2026, 11, 7));
  assert.equal(file.name, 'osake-log-20261207.txt');
  assert.equal(file.type, 'text/plain');
  assert.equal(await file.text(), '{"app":"osake-log"}');
});

test('needsBackupReminder', () => {
  const now = Date.now();
  assert.equal(needsBackupReminder(null, now, false), false);
  assert.equal(needsBackupReminder(null, now, true), true);
  assert.equal(needsBackupReminder(now - 13 * DAY, now, true), false);
  assert.equal(needsBackupReminder(now - 14 * DAY, now, true), true);
});
