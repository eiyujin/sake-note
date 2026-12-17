import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDrink, createTasting, averageRating, latestPhoto } from '../js/model.js';

test('createTasting rejects ratings outside 1-5 integers', () => {
  for (const rating of [6, 0, 2.5, undefined]) {
    assert.throws(() => createTasting({ drinkId: 'd', rating }), `rating ${rating}`);
  }
});

test('createTasting fills defaults', () => {
  const t = createTasting({ drinkId: 'd', rating: 4, date: '2026-12-17' });
  assert.equal(typeof t.id, 'string');
  assert.equal(t.drinkId, 'd');
  assert.equal(t.rating, 4);
  assert.equal(t.date, '2026-12-17');
  assert.equal(t.photo, null);
  assert.equal(t.place, '');
  assert.equal(typeof t.createdAt, 'number');
});

test('createDrink rejects an unknown category', () => {
  assert.throws(() => createDrink({ category: 'sochu', name: 'x' }));
});

test('createDrink rejects an empty name', () => {
  assert.throws(() => createDrink({ category: 'sake', name: '  ' }));
});

test('createDrink fills defaults with undetermined taste', () => {
  const d = createDrink({ category: 'sake', name: '獺祭' });
  assert.equal(d.category, 'sake');
  assert.equal(d.name, '獺祭');
  assert.equal(d.description, '');
  assert.equal(d.shopUrl, null);
  assert.equal(d.source, null);
  assert.deepEqual(d.taste, { x: null, y: null });
  assert.deepEqual(d.tasteAuto, { x: null, y: null });
  assert.equal(d.tasteManual, false);
});

test('averageRating', () => {
  assert.equal(averageRating([]), null);
  assert.equal(averageRating([{ rating: 4 }, { rating: 5 }]), 4.5);
});

test('latestPhoto picks the newest tasting that has a photo', () => {
  const a = { date: '2026-12-01', createdAt: 1, photo: 'A' };
  const b = { date: '2026-12-10', createdAt: 2, photo: 'B' };
  const c = { date: '2026-12-15', createdAt: 3, photo: null };
  assert.equal(latestPhoto([a, c, b]), 'B');
  assert.equal(latestPhoto([c]), null);
  assert.equal(latestPhoto([]), null);
});
