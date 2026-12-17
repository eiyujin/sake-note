import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../worker/index.js';

const ALLOWED = 'https://eiyujin.github.io';
const env = { YAHOO_CLIENT_ID: 'secret-id' };

function fakeFetch(status = 200, body = { hits: [] }) {
  const calls = [];
  const fn = async (url) => {
    calls.push(String(url));
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
  fn.calls = calls;
  return fn;
}

const req = (path, origin = ALLOWED, method = 'GET') =>
  new Request(`https://relay.example.workers.dev${path}`, { method, headers: origin ? { Origin: origin } : {} });

test('forwards the query to Yahoo with the secret client id', async () => {
  const f = fakeFetch(200, { hits: [{ name: 'x' }] });
  const res = await handleRequest(req('/search?q=%E7%8D%BA%E7%A5%AD'), env, f);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ALLOWED);
  assert.deepEqual(await res.json(), { hits: [{ name: 'x' }] });
  const url = new URL(f.calls[0]);
  assert.equal(url.origin + url.pathname, 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch');
  assert.equal(url.searchParams.get('appid'), 'secret-id');
  assert.equal(url.searchParams.get('query'), '獺祭');
  assert.equal(url.searchParams.get('results'), '10');
});

test('allows the local development origin', async () => {
  const res = await handleRequest(req('/search?q=a', 'http://localhost:8080'), env, fakeFetch());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'http://localhost:8080');
});

test('rejects other origins and requests without an origin', async () => {
  const f = fakeFetch();
  assert.equal((await handleRequest(req('/search?q=a', 'https://evil.example'), env, f)).status, 403);
  assert.equal((await handleRequest(req('/search?q=a', null), env, f)).status, 403);
  assert.equal(f.calls.length, 0);
});

test('answers the CORS preflight', async () => {
  const res = await handleRequest(req('/search', ALLOWED, 'OPTIONS'), env, fakeFetch());
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ALLOWED);
  assert.match(res.headers.get('Access-Control-Allow-Methods'), /GET/);
});

test('rejects a missing or overly long query', async () => {
  const f = fakeFetch();
  assert.equal((await handleRequest(req('/search?q=%20'), env, f)).status, 400);
  assert.equal((await handleRequest(req(`/search?q=${'a'.repeat(101)}`), env, f)).status, 400);
  assert.equal(f.calls.length, 0);
});

test('unknown paths return 404', async () => {
  assert.equal((await handleRequest(req('/other?q=a'), env, fakeFetch())).status, 404);
});

test('a Yahoo error becomes 502 with CORS headers so the app can show a message', async () => {
  const res = await handleRequest(req('/search?q=a'), env, fakeFetch(429, { Error: { Message: 'too many' } }));
  assert.equal(res.status, 502);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ALLOWED);
  assert.equal((await res.json()).upstreamStatus, 429);
});
