import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeYahoo } from '../js/search/normalize.js';
import { searchYahoo } from '../js/search/search.js';

const fixture = JSON.parse(await readFile(new URL('./fixtures/yahoo-sample.json', import.meta.url), 'utf8'));

test('normalizeYahoo maps the fields the app uses', () => {
  const [a, b] = normalizeYahoo(fixture);
  assert.equal(a.source, 'yahoo');
  assert.equal(a.name, 'テスト酒 純米吟醸 720ml');
  assert.equal(a.url, 'https://store.shopping.yahoo.co.jp/example-shop/test-1.html');
  assert.equal(a.imageUrl, 'https://item-shopping.c.yimg.jp/i/g/example-shop_test-1');
  assert.equal(a.shopName, 'テスト酒店');
  assert.equal(a.price, 1650);
  assert.equal(b.imageUrl, null);
  assert.equal(b.price, null);
});

test('normalizeYahoo turns <br> into line breaks, strips tags and decodes entities', () => {
  const [a] = normalizeYahoo(fixture);
  assert.equal(a.description, '山田錦を50％まで磨いた純米吟醸。\n日本酒度：＋３　酸度：1.4\nすっきり辛口 & 香り穏やか');
  assert.ok(!a.description.includes('<'));
});

test('normalizeYahoo returns [] for an empty or odd response', () => {
  assert.deepEqual(normalizeYahoo({}), []);
  assert.deepEqual(normalizeYahoo(null), []);
});

test('normalizeYahoo drops items whose url is not http(s)', () => {
  const items = normalizeYahoo({ hits: [{ name: 'x', url: 'javascript:alert(1)', seller: {} }] });
  assert.deepEqual(items, []);
});

const ok = (body) => async () => new Response(JSON.stringify(body), { status: 200 });

test('searchYahoo calls the relay with the keyword and returns items', async () => {
  let called = null;
  const fetchFn = async (url) => { called = String(url); return ok(fixture)(); };
  const res = await searchYahoo('獺祭', { fetchFn, endpoint: 'https://relay.example/search' });
  assert.equal(new URL(called).searchParams.get('q'), '獺祭');
  assert.equal(res.error, null);
  assert.equal(res.items.length, 2);
});

test('searchYahoo reports offline instead of throwing', async () => {
  const fetchFn = async () => { throw new TypeError('Failed to fetch'); };
  const res = await searchYahoo('獺祭', { fetchFn, endpoint: 'https://relay.example/search' });
  assert.deepEqual(res.items, []);
  assert.match(res.error, /検索できません/);
});

test('searchYahoo reports a server error', async () => {
  const fetchFn = async () => new Response('{}', { status: 502 });
  const res = await searchYahoo('獺祭', { fetchFn, endpoint: 'https://relay.example/search' });
  assert.deepEqual(res.items, []);
  assert.match(res.error, /検索できません/);
});

test('searchYahoo reports zero results', async () => {
  const res = await searchYahoo('ないお酒', { fetchFn: ok({ hits: [] }), endpoint: 'https://relay.example/search' });
  assert.deepEqual(res.items, []);
  assert.match(res.error, /見つかりませんでした/);
});

test('searchYahoo reports when the relay is not configured', async () => {
  const res = await searchYahoo('獺祭', { fetchFn: ok({}), endpoint: '' });
  assert.match(res.error, /設定されていません/);
});
