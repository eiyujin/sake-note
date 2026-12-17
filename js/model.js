// お酒（銘柄）と飲んだ回のデータ生成・検証（純粋関数）
import { getCategory } from './categories.js';

const str = (v) => (v == null ? '' : String(v));

export function createDrink(fields) {
  const { category, name } = fields;
  if (!getCategory(category)) throw new Error(`不明な種類です: ${category}`);
  if (!str(name).trim()) throw new Error('お酒の名前を入力してください');
  const now = Date.now();
  return {
    id: fields.id ?? crypto.randomUUID(),
    category,
    name: str(name).trim(),
    description: str(fields.description),
    shopUrl: fields.shopUrl || null,
    shopName: fields.shopName || null,
    source: fields.source || null,
    taste: { x: fields.taste?.x ?? null, y: fields.taste?.y ?? null },
    tasteAuto: { x: fields.tasteAuto?.x ?? null, y: fields.tasteAuto?.y ?? null },
    tasteManual: Boolean(fields.tasteManual),
    createdAt: fields.createdAt ?? now,
    updatedAt: now,
  };
}

export function createTasting(fields) {
  const { rating } = fields;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('★は1〜5で選んでください');
  }
  if (!fields.drinkId) throw new Error('お酒が指定されていません');
  const now = Date.now();
  return {
    id: fields.id ?? crypto.randomUUID(),
    drinkId: fields.drinkId,
    date: fields.date || new Date().toLocaleDateString('sv-SE'), // YYYY-MM-DD（端末の日付）
    rating,
    place: str(fields.place),
    food: str(fields.food),
    companions: str(fields.companions),
    memo: str(fields.memo),
    photo: fields.photo ?? null,
    createdAt: fields.createdAt ?? now,
    updatedAt: now,
  };
}

export function averageRating(tastings) {
  if (!tastings.length) return null;
  return tastings.reduce((s, t) => s + t.rating, 0) / tastings.length;
}

const newestFirst = (a, b) => (b.date === a.date ? b.createdAt - a.createdAt : b.date < a.date ? -1 : 1);

export function latestPhoto(tastings) {
  return [...tastings].sort(newestFirst).find((t) => t.photo)?.photo ?? null;
}

export function sortTastingsNewestFirst(tastings) {
  return [...tastings].sort(newestFirst);
}
