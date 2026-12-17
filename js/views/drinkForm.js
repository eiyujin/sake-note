// お酒の新規登録・編集
import { getCategory } from '../categories.js';
import { getDrink, putDrink, putTasting } from '../db.js';
import { append, h, safeUrl } from '../dom.js';
import { createDrink, createTasting } from '../model.js';
import { estimateTaste } from '../taste.js';
import { mountSearch } from './searchBox.js';
import { tastingFields } from './tastingFields.js';

const SHOP_LABEL = { yahoo: 'Yahoo!ショッピング' };

export async function renderDrinkForm(container, ctx, { category, drinkId }) {
  const existing = drinkId ? await getDrink(ctx.db, drinkId) : null;
  if (drinkId && !existing) {
    container.append(h('p', { class: 'error' }, 'このお酒は見つかりませんでした。'));
    return;
  }
  const categoryId = existing?.category ?? category;
  const cat = getCategory(categoryId);
  ctx.setTab(categoryId);

  // 画面上の状態
  const state = {
    source: existing?.source ?? null,
    shopName: existing?.shopName ?? null,
    taste: { ...(existing?.taste ?? { x: null, y: null }) },
    tasteAuto: { ...(existing?.tasteAuto ?? { x: null, y: null }) },
    tasteManual: existing?.tasteManual ?? false,
  };

  const name = h('input', { type: 'text', name: 'name', autocomplete: 'off' });
  name.value = existing?.name ?? '';
  const description = h('textarea', { name: 'description', placeholder: '産地や味の説明（商品を選ぶと自動で入ります。手入力もできます）' });
  description.value = existing?.description ?? '';
  const shopUrl = h('input', { type: 'url', name: 'shopUrl', placeholder: 'https://…' });
  shopUrl.value = existing?.shopUrl ?? '';
  const shopInfo = h('p', { class: 'muted' });
  const paintShop = () => {
    shopInfo.textContent = state.source ? `${SHOP_LABEL[state.source]}${state.shopName ? `（${state.shopName}）` : ''}の商品を選択中` : '';
  };
  paintShop();

  // 味の位置スライダー
  const sliders = {};
  const sliderRow = (axis, left, right) => {
    const range = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': `${left}↔${right}` });
    const status = h('div', { class: 'status' });
    range.addEventListener('input', () => {
      state.taste[axis] = Number(range.value);
      state.tasteManual = true;
      paintSliders();
    });
    sliders[axis] = { range, status };
    return h('div', { class: 'slider-row' }, h('div', { class: 'ends' }, h('span', {}, left), h('span', {}, right)), range, status);
  };
  const paintSliders = () => {
    for (const axis of ['x', 'y']) {
      const v = state.taste[axis];
      sliders[axis].range.value = v ?? 50;
      sliders[axis].status.textContent = v == null ? '判定できず（動かすと設定されます）' : state.tasteManual ? '手で調整済み' : '説明から自動判定';
    }
  };

  // 説明から味を判定し直す。手で調整済みなら上書きの確認をする
  const applyEstimate = (askBeforeOverwrite) => {
    if (askBeforeOverwrite && state.tasteManual && !confirm('手で直した味の位置を上書きしますか？')) return;
    const est = estimateTaste(categoryId, description.value);
    state.taste = { ...est };
    state.tasteAuto = { ...est };
    state.tasteManual = false;
    paintSliders();
  };

  // 説明を書き換えたら、手で調整していない場合に限り自動で判定し直す
  description.addEventListener('change', () => {
    if (!state.tasteManual) applyEstimate(false);
  });

  const searchBox = h('div');
  mountSearch(searchBox, (item) => {
    if (item.name && (!name.value.trim() || confirm(`名前を「${item.name}」に置き換えますか？`))) name.value = item.name;
    description.value = item.description ?? '';
    shopUrl.value = item.url ?? '';
    state.source = item.source;
    state.shopName = item.shopName ?? null;
    paintShop();
    applyEstimate(true);
  }, { initialKeyword: existing?.name ?? '' });

  const tasting = existing ? null : tastingFields(ctx);
  const error = h('p', { class: 'error', role: 'alert' });

  let saving = false; // 保存ボタンの二重押しで二重登録しない
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    saving = true;
    const submit = e.currentTarget.querySelector('button[type=submit]');
    submit.disabled = true;
    try {
      await doSave();
    } finally {
      saving = false;
      submit.disabled = false;
    }
  };

  const doSave = async () => {
    error.textContent = '';
    const urlText = shopUrl.value.trim();
    if (urlText && !safeUrl(urlText)) {
      error.textContent = 'ショップURLは https:// から始まるURLを入力してください。';
      return;
    }
    if (!urlText) {
      state.source = null;
      state.shopName = null;
    }
    try {
      const drink = createDrink({
        ...(existing ?? {}),
        category: categoryId,
        name: name.value,
        description: description.value,
        shopUrl: urlText ? safeUrl(urlText) : null,
        shopName: state.shopName,
        source: state.source,
        taste: state.taste,
        tasteAuto: state.tasteAuto,
        tasteManual: state.tasteManual,
      });
      let newTasting = null;
      if (tasting) newTasting = createTasting({ drinkId: drink.id, ...(await tasting.values()) });
      await putDrink(ctx.db, drink);
      if (newTasting) await putTasting(ctx.db, newTasting);
      ctx.navigate(`#/drink/${drink.id}`);
    } catch (err) {
      error.textContent = err.message;
    }
  };

  const unlink = h('button', {
    type: 'button',
    class: 'small',
    onclick: () => { shopUrl.value = ''; state.source = null; state.shopName = null; paintShop(); },
  }, '商品の紐づけを外す');

  append(container, 
    h('h1', {}, existing ? `${existing.name} を編集` : `${cat.label}を記録する`),
    h('form', { onsubmit: save, novalidate: true },
      h('section', { class: 'card' },
        h('h2', {}, '商品を探す'),
        h('p', { class: 'muted' }, '見つからないときや電波がないときは、このまま下に手入力して保存できます。'),
        searchBox,
      ),
      h('section', { class: 'card' },
        h('label', { class: 'field' }, h('span', { class: 'required' }, 'お酒の名前'), name),
        h('label', { class: 'field' }, '商品説明', description),
        h('button', { type: 'button', class: 'small', onclick: () => applyEstimate(true) }, '説明から味を判定'),
        h('label', { class: 'field' }, 'ショップURL（任意）', shopUrl),
        shopInfo,
        unlink,
      ),
      h('section', { class: 'card' },
        h('h2', {}, '味の位置'),
        sliderRow('x', cat.axes.x.left, cat.axes.x.right),
        sliderRow('y', cat.axes.y.bottom, cat.axes.y.top),
      ),
      tasting && h('section', { class: 'card' }, h('h2', {}, '今回飲んだ記録'), tasting.element),
      error,
      h('div', { class: 'row' },
        h('button', { type: 'submit', class: 'primary' }, '保存する'),
        h('a', { class: 'btn', href: existing ? `#/drink/${existing.id}` : `#/${categoryId}` }, 'キャンセル'),
      ),
    ),
  );
  paintSliders();
}
