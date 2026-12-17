// お酒の詳細: 写真・説明・ショップ・味の位置・飲んだ回の一覧
import { getCategory } from '../categories.js';
import { deleteDrink, deleteTasting, getDrink, listTastings } from '../db.js';
import { append, h, safeUrl, stars } from '../dom.js';
import { computePoints, renderMap } from '../map.js';
import { averageRating, latestPhoto, sortTastingsNewestFirst } from '../model.js';

const SHOP_LABEL = { rakuten: '楽天市場で見る', yahoo: 'Yahoo!ショッピングで見る' };

export async function renderDrinkDetail(container, ctx, drinkId) {
  const drink = await getDrink(ctx.db, drinkId);
  if (!drink) {
    container.append(h('p', { class: 'error' }, 'このお酒は見つかりませんでした（削除された可能性があります）。'));
    return;
  }
  const cat = getCategory(drink.category);
  ctx.setTab(drink.category);
  const tastings = sortTastingsNewestFirst(await listTastings(ctx.db, drink.id));
  const avg = averageRating(tastings);
  const photo = latestPhoto(tastings);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  renderMap(svg, drink.category, computePoints([drink], { [drink.id]: tastings }));

  const shopHref = safeUrl(drink.shopUrl);
  const desc = h('div', { class: 'desc' }, drink.description);
  const longDesc = drink.description.length > 200;
  if (longDesc) desc.classList.add('collapsed');

  const removeDrink = async () => {
    const msg = tastings.length
      ? `「${drink.name}」と、飲んだ記録${tastings.length}件を削除します。よろしいですか？`
      : `「${drink.name}」を削除します。よろしいですか？`;
    if (!confirm(msg)) return;
    await deleteDrink(ctx.db, drink.id);
    ctx.navigate(`#/${drink.category}`);
  };

  append(container, 
    h('div', { class: 'row' }, h('a', { href: `#/${drink.category}` }, `← ${cat.label}の一覧`)),
    photo && h('img', { class: 'hero', src: ctx.objectUrl(photo), alt: drink.name }),
    h('h1', {}, drink.name),
    h('p', {},
      h('span', { class: 'stars' }, stars(avg)), ' ',
      h('span', { class: 'muted' }, avg == null ? 'まだ★がありません' : `平均 ${avg.toFixed(1)}・${tastings.length}回`),
    ),
    h('div', { class: 'row' },
      h('a', { class: 'btn primary', href: `#/drink/${drink.id}/taste` }, 'また飲んだ'),
      h('a', { class: 'btn', href: `#/drink/${drink.id}/edit` }, '編集'),
      h('span', { class: 'spacer' }),
      h('button', { type: 'button', class: 'danger', onclick: removeDrink }, '削除'),
    ),
    h('section', { class: 'card' },
      h('h2', {}, '味の位置'),
      h('div', { class: 'map-wrap' }, svg),
      (drink.taste.x == null || drink.taste.y == null) && h('p', { class: 'muted' }, '味が判定できなかった軸は中央に置いています。「編集」から調整できます。'),
    ),
    (drink.description || shopHref) && h('section', { class: 'card' },
      h('h2', {}, '商品の情報'),
      drink.description && desc,
      longDesc && h('button', {
        type: 'button', class: 'small',
        onclick: (e) => { desc.classList.toggle('collapsed'); e.target.textContent = desc.classList.contains('collapsed') ? 'もっと見る' : '閉じる'; },
      }, 'もっと見る'),
      drink.description && drink.source && h('p', { class: 'muted' }, '※ ショップの商品説明です（公式の情報ではありません）。'),
      shopHref && h('p', {}, h('a', { class: 'btn', href: shopHref, target: '_blank', rel: 'noopener noreferrer' }, SHOP_LABEL[drink.source] ?? 'ショップで見る')),
    ),
    h('h2', {}, '飲んだ記録'),
    tastings.length === 0
      ? h('p', { class: 'empty' }, 'まだ記録がありません。「また飲んだ」から追加できます。')
      : tastings.map((t) => tastingCard(ctx, drink, t)),
  );
}

function tastingCard(ctx, drink, t) {
  const remove = async () => {
    if (!confirm(`${t.date} の記録を削除します。よろしいですか？`)) return;
    await deleteTasting(ctx.db, t.id);
    ctx.navigate(`#/drink/${drink.id}`);
  };
  const meta = [
    t.place && `お店: ${t.place}`,
    t.food && `料理: ${t.food}`,
    t.companions && `一緒に: ${t.companions}`,
  ].filter(Boolean);
  return h('article', { class: 'card tasting' },
    t.photo && h('img', { src: ctx.objectUrl(t.photo), alt: `${t.date}の写真` }),
    h('div', {}, h('strong', {}, t.date), ' ', h('span', { class: 'stars' }, stars(t.rating))),
    meta.length > 0 && h('div', { class: 'meta' }, meta.join(' ／ ')),
    t.memo && h('p', { class: 'memo' }, t.memo),
    h('div', { class: 'row' },
      h('a', { class: 'btn small', href: `#/tasting/${t.id}/edit` }, '編集'),
      h('button', { type: 'button', class: 'small danger', onclick: remove }, '削除'),
    ),
  );
}
