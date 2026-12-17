// 商品検索の中継（Cloudflare Worker）の URL。
// Yahoo! の Client ID はここには置かない（Worker のシークレットに置く）。
const PRODUCTION_ENDPOINT = ''; // Worker を公開したあとに設定する
const isLocal = globalThis.location?.hostname === 'localhost';

export const CONFIG = {
  searchEndpoint: isLocal ? 'http://localhost:8787/search' : PRODUCTION_ENDPOINT,
};
