// 「飲んだ回」の入力欄（新規お酒の画面と、飲んだ回の画面で共用）
import { h, todayString } from '../dom.js';
import { resizeImage } from '../photo.js';

export function tastingFields(ctx, initial = {}) {
  let rating = initial.rating ?? null;
  let photo = initial.photo ?? null;
  let pendingPhoto = Promise.resolve(); // 写真の縮小中に保存されても待てるようにする

  const preview = h('div');
  const showPhoto = () => {
    preview.replaceChildren(
      photo
        ? h('div', {},
            h('img', { class: 'photo-preview', src: ctx.objectUrl(photo), alt: '選んだ写真' }),
            h('button', { type: 'button', class: 'small', onclick: () => { photo = null; fileInput.value = ''; showPhoto(); } }, '写真を外す'))
        : '',
    );
  };
  const photoStatus = h('span', { class: 'muted' });
  const fileInput = h('input', {
    type: 'file',
    accept: 'image/*',
    onchange: () => {
      const file = fileInput.files[0];
      if (!file) return;
      photoStatus.textContent = '写真を縮小しています…';
      pendingPhoto = resizeImage(file).then(
        (blob) => { photo = blob; photoStatus.textContent = ''; },
        (err) => { photoStatus.textContent = `写真を読み込めませんでした: ${err.message}`; },
      ).then(showPhoto);
    },
  });
  showPhoto();

  const starButtons = [1, 2, 3, 4, 5].map((n) =>
    h('button', {
      type: 'button',
      'aria-label': `★${n}`,
      onclick: () => { rating = n; paintStars(); },
    }, '★'),
  );
  const paintStars = () => starButtons.forEach((b, i) => {
    b.classList.toggle('on', rating != null && i < rating);
    b.setAttribute('aria-pressed', String(rating === i + 1));
  });
  paintStars();

  const input = (name, label, value, attrs = {}) => {
    const el = h(attrs.multiline ? 'textarea' : 'input', { name, ...(attrs.multiline ? {} : { type: attrs.type ?? 'text' }) });
    el.value = value ?? '';
    return [el, h('label', { class: 'field' }, label, el)];
  };
  const [date, dateField] = input('date', '飲んだ日', initial.date ?? todayString(), { type: 'date' });
  const [place, placeField] = input('place', 'お店', initial.place);
  const [food, foodField] = input('food', '一緒に飲んだ料理', initial.food);
  const [companions, companionsField] = input('companions', '誰と飲んだか', initial.companions);
  const [memo, memoField] = input('memo', 'メモ', initial.memo, { multiline: true });

  const element = h('div', {},
    h('div', { class: 'field' }, h('span', { class: 'muted required' }, '★評価'), h('div', { class: 'star-input', role: 'group', 'aria-label': '★評価' }, starButtons)),
    h('label', { class: 'field' }, '写真', fileInput, photoStatus),
    preview,
    dateField, placeField, foodField, companionsField, memoField,
  );

  return {
    element,
    values: async () => {
      await pendingPhoto;
      return {
        rating,
        photo,
        date: date.value,
        place: place.value.trim(),
        food: food.value.trim(),
        companions: companions.value.trim(),
        memo: memo.value.trim(),
      };
    },
  };
}
