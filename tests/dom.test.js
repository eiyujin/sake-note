import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl } from '../js/dom.js';

test('safeUrl keeps http and https links', () => {
  assert.equal(safeUrl('https://item.rakuten.co.jp/x/y/'), 'https://item.rakuten.co.jp/x/y/');
  assert.equal(safeUrl(' http://example.com '), 'http://example.com/');
});

test('safeUrl rejects script and other schemes', () => {
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('data:text/html,hi'), null);
  assert.equal(safeUrl('ふつうの文字'), null);
  assert.equal(safeUrl(''), null);
  assert.equal(safeUrl(null), null);
});
