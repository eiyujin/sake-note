import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePoints } from '../js/map.js';

const drink = (id, taste) => ({ id, name: id, taste });

test('a null axis is placed at the centre and marked undetermined', () => {
  const [p] = computePoints([drink('a', { x: null, y: 80 })], {});
  assert.deepEqual(p, { id: 'a', name: 'a', x: 50, y: 80, rating: null, undetermined: true });
});

test('a fully determined drink is not marked undetermined', () => {
  const [p] = computePoints([drink('a', { x: 20, y: 70 })], {});
  assert.equal(p.undetermined, false);
  assert.equal(p.x, 20);
});

test('rating is the average of the drink\'s tastings', () => {
  const [p] = computePoints([drink('a', { x: 1, y: 1 })], { a: [{ rating: 3 }, { rating: 4 }] });
  assert.equal(p.rating, 3.5);
});

test('a drink with no tastings has a null rating', () => {
  const [p] = computePoints([drink('a', { x: 1, y: 1 })], { a: [] });
  assert.equal(p.rating, null);
});
