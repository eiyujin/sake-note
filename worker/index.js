// Cloudflare Worker: Yahoo!ショッピング商品検索の中継
// ブラウザから Yahoo! を直接呼べない（CORS 非対応）ため、ここで代わりに呼んで結果を返す。
// Client ID は Worker のシークレット YAHOO_CLIENT_ID に置き、公開リポジトリには載せない。

const YAHOO = 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch';
const ALLOWED_ORIGINS = ['https://eiyujin.github.io', 'http://localhost:8080'];
const MAX_QUERY = 100;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...(origin ? cors(origin) : {}) },
  });
}

export async function handleRequest(request, env, fetchFn = fetch) {
  const origin = request.headers.get('Origin');
  if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: 'forbidden' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });

  const url = new URL(request.url);
  if (url.pathname !== '/search') return json({ error: 'not found' }, 404, origin);
  const q = (url.searchParams.get('q') ?? '').trim();
  if (!q || q.length > MAX_QUERY) return json({ error: 'bad query' }, 400, origin);

  const upstream = new URL(YAHOO);
  upstream.searchParams.set('appid', env.YAHOO_CLIENT_ID);
  upstream.searchParams.set('query', q);
  upstream.searchParams.set('results', '10');

  const res = await fetchFn(upstream);
  if (!res.ok) return json({ error: 'upstream error', upstreamStatus: res.status }, 502, origin);
  return json(await res.json(), 200, origin);
}

export default {
  fetch: (request, env) => handleRequest(request, env),
};
