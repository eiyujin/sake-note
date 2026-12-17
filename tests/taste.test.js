import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateTaste, parseSakeNumbers, sakeIndices, RICH_ACID_COEF } from '../js/taste.js';

const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg ?? ''} expected ${expected}±${tol}, got ${actual}`);

test('RICH_ACID_COEF is the value the user chose', () => {
  assert.equal(RICH_ACID_COEF, 1.88);
});

test('parseSakeNumbers reads full-width digits and plus sign', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度：＋３　酸度：1.4'), { smv: 3, acidity: 1.4 });
});

test('parseSakeNumbers treats ▲ as minus', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度 ▲2.5／酸度 1.6'), { smv: -2.5, acidity: 1.6 });
});

test('parseSakeNumbers reads ascii and full-width minus signs', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度-1、酸度1.3'), { smv: -1, acidity: 1.3 });
  assert.deepEqual(parseSakeNumbers('日本酒度－1、酸度1.3'), { smv: -1, acidity: 1.3 });
  assert.deepEqual(parseSakeNumbers('日本酒度−1、酸度1.3'), { smv: -1, acidity: 1.3 });
});

test('parseSakeNumbers takes the midpoint of a range', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度 +3〜+5 酸度 1.2〜1.4'), { smv: 4, acidity: 1.3 });
});

test('parseSakeNumbers reads ±0 as zero', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度：±0　酸度：1.5'), { smv: 0, acidity: 1.5 });
});

test('parseSakeNumbers reads bracketed labels', () => {
  assert.deepEqual(parseSakeNumbers('【日本酒度】+3　【酸度】1.4'), { smv: 3, acidity: 1.4 });
  assert.deepEqual(parseSakeNumbers('「日本酒度」-2 「酸度」1.6'), { smv: -2, acidity: 1.6 });
});

test('parseSakeNumbers skips a parenthesised aside after the label', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度(SMV)：+3 酸度（総酸）：1.2'), { smv: 3, acidity: 1.2 });
});

test('parseSakeNumbers reads katakana ー before a digit as minus', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度：ー2　酸度：1.4'), { smv: -2, acidity: 1.4 });
});

test('parseSakeNumbers allows 約 before the number', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度：約+3 酸度：約1.3'), { smv: 3, acidity: 1.3 });
});

test('parseSakeNumbers reads the combined 日本酒度／酸度 form', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度／酸度：+3／1.4'), { smv: 3, acidity: 1.4 });
  assert.deepEqual(parseSakeNumbers('日本酒度・酸度 -1・1.6'), { smv: -1, acidity: 1.6 });
});

test('parseSakeNumbers does not mistake アミノ酸度 for 酸度', () => {
  assert.deepEqual(parseSakeNumbers('日本酒度+2 アミノ酸度1.0 酸度1.5'), { smv: 2, acidity: 1.5 });
  assert.deepEqual(parseSakeNumbers('日本酒度+2 アミノ酸度1.0'), { smv: 2, acidity: null });
});

test('parseSakeNumbers returns nulls when no numbers are present', () => {
  assert.deepEqual(parseSakeNumbers('フルーティーな香り'), { smv: null, acidity: null });
});

test('sakeIndices follows the Sato formula', () => {
  const r = sakeIndices(3, 1.2);
  near(r.sweetDry, -0.08, 0.005, 'sweetDry');
  near(r.richLight, 65.3838 + RICH_ACID_COEF * 1.2 - 68.54, 0.005, 'richLight');
});

test('estimateTaste places dry sake to the right and sweet sake to the left', () => {
  near(estimateTaste('sake', '日本酒度+10 酸度1.6').x, 69.8, 0.2, 'dry');
  near(estimateTaste('sake', '日本酒度-5 酸度1.2').x, 38.9, 0.2, 'sweet');
});

test('estimateTaste falls back to sake keywords', () => {
  assert.ok(estimateTaste('sake', 'すっきり辛口').x > 50);
  assert.ok(estimateTaste('sake', '濃醇旨口').y > 50);
});

test('estimateTaste treats katakana スッキリ like すっきり', () => {
  const { y } = estimateTaste('sake', 'スッキリとした味わい');
  assert.ok(y !== null && y < 50, `y=${y}`);
});

test('estimateTaste ignores 非公開 sake numbers', () => {
  assert.deepEqual(estimateTaste('sake', '■日本酒度：非公開\n■酸度：非公開'), { x: null, y: null });
});

test('estimateTaste reads wine keywords', () => {
  assert.ok(estimateTaste('wine', 'やや辛口の白').x > 50);
  assert.ok(estimateTaste('wine', 'フルボディの赤').y > 50);
});

test('estimateTaste maps beer IBU to bitterness', () => {
  assert.equal(estimateTaste('beer', 'IBU 40').y, 50);
  assert.equal(estimateTaste('beer', 'IBU：120').y, 100);
});

test('estimateTaste reads whisky smoky keywords', () => {
  assert.ok(estimateTaste('whisky', 'ピートの効いたスモーキーな味わい').y > 50);
});

test('estimateTaste returns nulls when nothing is recognised', () => {
  assert.deepEqual(estimateTaste('beer', '限定醸造の一本'), { x: null, y: null });
});
