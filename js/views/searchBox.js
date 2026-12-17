// 商品検索の入力欄と結果一覧
import { h } from '../dom.js';
import { searchYahoo } from '../search/search.js';

export function mountSearch(containerEl, onPick, { initialKeyword = '' } = {}) {
  const keyword = h('input', { type: 'search', name: 'keyword', placeholder: 'お酒の名前で探す', enterkeyhint: 'search' });
  keyword.value = initialKeyword;
  const message = h('p', { class: 'muted', role: 'status' });
  const results = h('ul', { class: 'search-results' });
  const button = h('button', { type: 'button', onclick: () => run() }, '検索');

  keyword.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // フォームの保存を走らせない
      run();
    }
  });

  async function run() {
    const q = keyword.value.trim();
    if (!q) {
      message.textContent = 'お酒の名前を入れてください。';
      return;
    }
    button.disabled = true;
    message.textContent = '検索しています…';
    results.replaceChildren();
    const { items, error } = await searchYahoo(q);
    button.disabled = false;
    message.textContent = error ?? `${items.length}件見つかりました。当てはまる商品を選んでください。`;
    results.replaceChildren(...items.map((item) =>
      h('li', {},
        h('button', {
          type: 'button',
          onclick: () => {
            onPick(item);
            results.replaceChildren();
            message.textContent = `「${item.name}」を選びました。`;
          },
        },
        item.imageUrl ? h('img', { src: item.imageUrl, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : '',
        h('span', {},
          h('span', {}, item.name),
          h('br'),
          h('span', { class: 'shop' }, `Yahoo!ショッピング・${item.shopName}${item.price != null ? `・${item.price.toLocaleString('ja-JP')}円` : ''}`),
        )),
      )));
  }

  containerEl.replaceChildren(
    h('div', { class: 'row' }, h('div', { style: 'flex:1' }, keyword), button),
    message,
    results,
  );
}
