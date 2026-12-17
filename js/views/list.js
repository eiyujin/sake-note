// 種類ごとのページ: マップと記録一覧
import { getCategory } from '../categories.js';
import { listDrinks, listTastings } from '../db.js';
import { append, h, stars } from '../dom.js';
import { computePoints, renderMap, ratingColor } from '../map.js';
import { averageRating, latestPhoto, sortTastingsNewestFirst } from '../model.js';

export const ICONS = { sake: '🍶', beer: '🍺', wine: '🍷', whisky: '🥃' };

export async function renderList(container, ctx, categoryId) {
  const category = getCategory(categoryId);
  ctx.setTab(categoryId);

  const drinks = await listDrinks(ctx.db, categoryId);
  const tastingsByDrinkId = {};
  await Promise.all(drinks.map(async (d) => (tastingsByDrinkId[d.id] = await listTastings(ctx.db, d.id))));

  // 最近飲んだ順
  const lastDate = (d) => sortTastingsNewestFirst(tastingsByDrinkId[d.id])[0]?.date ?? '';
  drinks.sort((a, b) => (lastDate(b) + b.updatedAt).localeCompare(lastDate(a) + a.updatedAt));

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  renderMap(svg, categoryId, computePoints(drinks, tastingsByDrinkId), (id) => ctx.navigate(`#/drink/${id}`));

  const legend = h('div', { class: 'legend' },
    [1, 2, 3, 4, 5].map((r) => h('span', {}, h('span', { class: 'dot', style: `background:${ratingColor(r)}` }), `★${r}`)),
    h('span', {}, h('span', { class: 'dot', style: `background:${ratingColor(null)}` }), '★なし'),
    h('span', {}, h('span', { class: 'dot dashed' }), '味は判定できず'),
  );

  append(container, 
    h('div', { class: 'page-head' },
      h('h1', {}, category.label),
      h('a', { class: 'btn primary', href: `#/${categoryId}/new` }, '＋ 記録する'),
    ),
    h('div', { class: 'map-wrap' }, svg, legend),
    h('p', { class: 'muted' }, '★が高いほど点が大きく濃くなります。点をタップすると詳細を開きます。'),
    drinks.length === 0
      ? h('p', { class: 'empty' }, `まだ${category.label}の記録がありません。「＋ 記録する」から始めましょう。`)
      : h('ul', { class: 'drink-list' }, drinks.map((d) => drinkItem(ctx, d, tastingsByDrinkId[d.id]))),
  );
}

function drinkItem(ctx, drink, tastings) {
  const photo = latestPhoto(tastings);
  const avg = averageRating(tastings);
  return h('li', { class: 'drink-item' },
    h('a', { href: `#/drink/${drink.id}` },
      photo ? h('img', { class: 'thumb', src: ctx.objectUrl(photo), alt: '' }) : h('span', { class: 'thumb', 'aria-hidden': 'true' }, ICONS[drink.category]),
      h('div', {},
        h('div', { class: 'name' }, drink.name),
        h('div', {}, h('span', { class: 'stars', 'aria-label': avg == null ? '★なし' : `★${avg.toFixed(1)}` }, stars(avg)),
          ' ', h('span', { class: 'muted' }, avg == null ? '' : avg.toFixed(1)),
          ' ', h('span', { class: 'muted' }, `・${tastings.length}回`)),
      ),
    ),
  );
}
