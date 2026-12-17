// 商品検索の中継（Cloudflare Worker）の URL。
// Yahoo! の Client ID はここには置かない（Worker のシークレットに置く）。
const PRODUCTION_ENDPOINT = 'https://sake-note-search.weiyuanjin2.workers.dev/search';
const isLocal = globalThis.location?.hostname === 'localhost';

export const CONFIG = {
  searchEndpoint: isLocal ? 'http://localhost:8787/search' : PRODUCTION_ENDPOINT,
};
