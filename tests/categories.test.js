import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_IDS, CATEGORIES, getCategory } from '../js/categories.js';

test('CATEGORY_IDS lists the four drink types in order', () => {
  assert.deepEqual(CATEGORY_IDS, ['sake', 'beer', 'wine', 'whisky']);
});

test('sake axes are sweet/dry and light/rich', () => {
  assert.deepEqual(CATEGORIES.sake.axes, {
    x: { left: '甘口', right: '辛口' },
    y: { bottom: '淡麗', top: '濃醇' },
  });
});

test('every category has the label and axes from the spec', () => {
  const expected = {
    sake: ['日本酒', '甘口', '辛口', '淡麗', '濃醇'],
    beer: ['ビール', '軽い', '重い', '苦味が弱い', '苦味が強い'],
    wine: ['ワイン', '甘口', '辛口', 'ライト', 'フルボディ'],
    whisky: ['ウイスキー', 'ライト', 'リッチ', 'まろやか', 'スモーキー'],
  };
  for (const [id, [label, left, right, bottom, top]] of Object.entries(expected)) {
    const c = CATEGORIES[id];
    assert.equal(c.id, id);
    assert.equal(c.label, label);
    assert.deepEqual(c.axes, { x: { left, right }, y: { bottom, top } });
  }
});

test('getCategory returns undefined for an unknown id', () => {
  assert.equal(getCategory('sochu'), undefined);
  assert.equal(getCategory('beer'), CATEGORIES.beer);
});
