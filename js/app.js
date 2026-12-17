// 起動とルーティング
import { openDb } from './db.js';
import { h } from './dom.js';
import { renderList } from './views/list.js';
import { renderDrinkForm } from './views/drinkForm.js';
import { renderDrinkDetail } from './views/drinkDetail.js';
import { renderTastingForm } from './views/tastingForm.js';
import { renderSettings, updateBackupBanner } from './views/settings.js';

const CAT = '(sake|beer|wine|whisky)';
const ROUTES = [
  [new RegExp(`^#/${CAT}$`), (c, ctx, [cat]) => renderList(c, ctx, cat)],
  [new RegExp(`^#/${CAT}/new$`), (c, ctx, [cat]) => renderDrinkForm(c, ctx, { category: cat })],
  [/^#\/drink\/([^/]+)$/, (c, ctx, [id]) => renderDrinkDetail(c, ctx, id)],
  [/^#\/drink\/([^/]+)\/edit$/, (c, ctx, [id]) => renderDrinkForm(c, ctx, { drinkId: id })],
  [/^#\/drink\/([^/]+)\/taste$/, (c, ctx, [id]) => renderTastingForm(c, ctx, { drinkId: id })],
  [/^#\/tasting\/([^/]+)\/edit$/, (c, ctx, [id]) => renderTastingForm(c, ctx, { tastingId: id })],
  [/^#\/settings$/, (c, ctx) => renderSettings(c, ctx)],
];

const view = document.getElementById('view');
let objectUrls = [];

function setTab(id) {
  for (const a of document.querySelectorAll('.tabs a')) {
    a.classList.toggle('active', a.dataset.tab === id);
  }
}

// 写真 Blob を表示用 URL にする。画面を切り替えると解放する
function objectUrl(blob) {
  const url = URL.createObjectURL(blob);
  objectUrls.push(url);
  return url;
}

let routeToken = 0;

// 画面は裏で組み立て、最新の画面切り替えのものだけを表示する（タブを素早く押しても画面が重ならない）
async function route(ctx) {
  const token = ++routeToken;
  const previousUrls = objectUrls;
  objectUrls = [];
  const hash = location.hash || '#/sake';
  const match = ROUTES.map(([re, fn]) => [hash.match(re), fn]).find(([m]) => m);
  if (!match) {
    location.replace('#/sake');
    return;
  }
  const [m, fn] = match;
  const next = document.createElement('div');
  try {
    await fn(next, ctx, m.slice(1).map(decodeURIComponent));
  } catch (err) {
    console.error(err);
    next.replaceChildren(h('p', { class: 'error' }, `表示できませんでした: ${err.message}`));
  }
  if (token !== routeToken) return; // もっと新しい画面切り替えが始まっている
  view.replaceChildren(...next.childNodes);
  window.scrollTo(0, 0);
  previousUrls.forEach((u) => URL.revokeObjectURL(u));
  updateBackupBanner(ctx);
}

async function start() {
  let db;
  try {
    db = await openDb();
  } catch (err) {
    view.replaceChildren(h('p', { class: 'error' }, `データを開けませんでした: ${err.message}`));
    return;
  }
  const ctx = {
    db,
    setTab,
    objectUrl,
    navigate: (hash) => {
      if (location.hash === hash) route(ctx);
      else location.hash = hash;
    },
  };
  window.addEventListener('hashchange', () => route(ctx));
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service Worker を登録できませんでした', err));
  }
  route(ctx);
}

start();
