// 飲んだ回の追加（また飲んだ）・編集
import { getDrink, getTasting, putTasting } from '../db.js';
import { append, h } from '../dom.js';
import { createTasting } from '../model.js';
import { tastingFields } from './tastingFields.js';

export async function renderTastingForm(container, ctx, { drinkId, tastingId }) {
  const existing = tastingId ? await getTasting(ctx.db, tastingId) : null;
  const drink = await getDrink(ctx.db, existing?.drinkId ?? drinkId);
  if ((tastingId && !existing) || !drink) {
    container.append(h('p', { class: 'error' }, '記録が見つかりませんでした。'));
    return;
  }
  ctx.setTab(drink.category);

  const fields = tastingFields(ctx, existing ?? {});
  const error = h('p', { class: 'error', role: 'alert' });

  let saving = false; // 保存ボタンの二重押しで二重登録しない
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    saving = true;
    const submit = e.currentTarget.querySelector('button[type=submit]');
    submit.disabled = true;
    error.textContent = '';
    try {
      const t = createTasting({ ...(existing ?? {}), drinkId: drink.id, ...(await fields.values()) });
      await putTasting(ctx.db, t);
      ctx.navigate(`#/drink/${drink.id}`);
    } catch (err) {
      error.textContent = err.message;
    } finally {
      saving = false;
      submit.disabled = false;
    }
  };

  append(container, 
    h('h1', {}, existing ? '飲んだ記録を編集' : `${drink.name} をまた飲んだ`),
    existing && h('p', { class: 'muted' }, drink.name),
    h('form', { onsubmit: save, novalidate: true },
      h('section', { class: 'card' }, fields.element),
      error,
      h('div', { class: 'row' },
        h('button', { type: 'submit', class: 'primary' }, '保存する'),
        h('a', { class: 'btn', href: `#/drink/${drink.id}` }, 'キャンセル'),
      ),
    ),
  );
}
