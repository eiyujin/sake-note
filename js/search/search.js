// 商品検索（中継 Worker 経由で Yahoo!ショッピング）
import { CONFIG } from '../config.js';
import { normalizeYahoo } from './normalize.js';

const OFFLINE = '検索できません（電波がないか、検索サービスが混み合っています）。手入力で記録できます。';

export async function searchYahoo(keyword, { fetchFn = fetch, endpoint = CONFIG.searchEndpoint } = {}) {
  if (!endpoint) return { items: [], error: '商品検索がまだ設定されていません。手入力で記録できます。' };
  const url = new URL(endpoint);
  url.searchParams.set('q', keyword.trim());
  let res;
  try {
    res = await fetchFn(url);
  } catch {
    return { items: [], error: OFFLINE };
  }
  if (!res.ok) return { items: [], error: OFFLINE };
  let json;
  try {
    json = await res.json();
  } catch {
    return { items: [], error: OFFLINE };
  }
  const items = normalizeYahoo(json);
  return { items, error: items.length ? null : '商品が見つかりませんでした。名前を変えて探すか、手入力で記録できます。' };
}
