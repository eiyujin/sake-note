// Yahoo!ショッピング商品検索の応答 → アプリ共通の SearchItem
// SearchItem = { source, name, description, url, imageUrl, shopName, price }
import { safeUrl } from '../dom.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function htmlToText(html) {
  return String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
      if (code[0] === '#') {
        const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
        return Number.isFinite(n) ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[code.toLowerCase()] ?? m;
    })
    .trim();
}

export function normalizeYahoo(json) {
  const hits = Array.isArray(json?.hits) ? json.hits : [];
  return hits
    .map((hit) => ({
      source: 'yahoo',
      name: htmlToText(hit.name),
      description: htmlToText(hit.description),
      url: safeUrl(hit.url),
      imageUrl: safeUrl(hit.image?.medium ?? hit.image?.small),
      shopName: hit.seller?.name ?? '',
      price: typeof hit.price === 'number' ? hit.price : null,
    }))
    .filter((item) => item.url && item.name);
}
