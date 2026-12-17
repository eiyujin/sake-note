// ポジショニングマップ: 点の計算（純粋）と SVG 描画
import { getCategory } from './categories.js';
import { averageRating } from './model.js';

export function computePoints(drinks, tastingsByDrinkId) {
  return drinks.map((d) => ({
    id: d.id,
    name: d.name,
    x: d.taste?.x ?? 50,
    y: d.taste?.y ?? 50,
    rating: averageRating(tastingsByDrinkId[d.id] ?? []),
    undetermined: d.taste?.x == null || d.taste?.y == null,
  }));
}

// ★1〜5 の色（薄い→濃い）。★なしは灰色
const COLORS = ['#f2d49b', '#e6b35a', '#d48f2c', '#b06a14', '#7f430a'];
const NO_RATING = '#b5b5b5';

export function ratingColor(rating) {
  if (rating == null) return NO_RATING;
  return COLORS[Math.min(5, Math.max(1, Math.round(rating))) - 1];
}

export function ratingRadius(rating) {
  return rating == null ? 2.2 : 1.8 + rating * 0.6;
}

const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}

export function renderMap(svgEl, categoryId, points, onSelect) {
  const { axes } = getCategory(categoryId);
  svgEl.replaceChildren();
  svgEl.setAttribute('viewBox', '-4 -9 108 118');
  svgEl.setAttribute('role', 'img');
  svgEl.setAttribute('aria-label', `${axes.x.left}↔${axes.x.right}、${axes.y.bottom}↔${axes.y.top} のマップ`);

  svgEl.append(
    el('rect', { x: 0, y: 0, width: 100, height: 100, class: 'map-bg' }),
    el('line', { x1: 50, y1: 0, x2: 50, y2: 100, class: 'map-axis' }),
    el('line', { x1: 0, y1: 50, x2: 100, y2: 50, class: 'map-axis' }),
    el('text', { x: 1.5, y: 48, class: 'map-label', 'text-anchor': 'start' }, axes.x.left),
    el('text', { x: 98.5, y: 48, class: 'map-label', 'text-anchor': 'end' }, axes.x.right),
    el('text', { x: 50, y: -3, class: 'map-label', 'text-anchor': 'middle' }, axes.y.top),
    el('text', { x: 50, y: 106, class: 'map-label', 'text-anchor': 'middle' }, axes.y.bottom),
  );

  // ★の低い点を先に描き、高い点を上に重ねる
  const sorted = [...points].sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0));
  for (const p of sorted) {
    const c = el('circle', {
      cx: p.x,
      cy: 100 - p.y,
      r: ratingRadius(p.rating),
      fill: ratingColor(p.rating),
      class: p.undetermined ? 'map-point undetermined' : 'map-point',
      tabindex: 0,
    });
    const stars = p.rating == null ? '★なし' : `★${p.rating.toFixed(1)}`;
    c.append(el('title', {}, `${p.name}（${stars}${p.undetermined ? '・味は判定できず' : ''}）`));
    const select = () => onSelect?.(p.id);
    c.addEventListener('click', select);
    c.addEventListener('keydown', (e) => e.key === 'Enter' && select());
    svgEl.append(c);
  }
}
