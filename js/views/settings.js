// 設定: バックアップの書き出し・読み込み、データ保護の状態
import { mergeBackup, needsBackupReminder, parseBackup, serializeBackup } from '../backup.js';
import { getAllData, getMeta, setMeta } from '../db.js';
import { append, h } from '../dom.js';

const LAST_BACKUP = 'lastBackupAt';

export async function renderSettings(container, ctx) {
  ctx.setTab('settings');
  const last = await getMeta(ctx.db, LAST_BACKUP);
  const { drinks, tastings } = await getAllData(ctx.db);
  const persisted = (await navigator.storage?.persisted?.()) ?? false;

  const status = h('p', { role: 'status' });
  const lastText = h('span', {}, last ? new Date(last).toLocaleString('ja-JP') : 'まだありません');

  const exportBackup = async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    status.textContent = 'バックアップを作っています…';
    try {
      const text = await serializeBackup(await getAllData(ctx.db));
      const stamp = new Date().toLocaleDateString('sv-SE').replaceAll('-', '');
      const file = new File([text], `osake-log-${stamp}.json`, { type: 'application/json' });
      let shared = false;
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'お酒記録のバックアップ' });
          shared = true;
        } catch (err) {
          if (err.name === 'AbortError') {
            status.textContent = '共有を取り消しました。';
            return;
          }
        }
      }
      if (!shared) {
        const a = h('a', { href: URL.createObjectURL(file), download: file.name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
      const now = Date.now();
      await setMeta(ctx.db, LAST_BACKUP, now);
      lastText.textContent = new Date(now).toLocaleString('ja-JP');
      status.textContent = shared
        ? 'バックアップを共有しました。Google ドライブなどスマホの外に保存しておくと安心です。'
        : `バックアップ（${file.name}）をダウンロードしました。Google ドライブなどスマホの外にも保存しておくと安心です。`;
      updateBackupBanner(ctx);
    } catch (err) {
      status.textContent = `バックアップを作れませんでした: ${err.message}`;
    } finally {
      button.disabled = false;
    }
  };

  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    onchange: async () => {
      const file = fileInput.files[0];
      if (!file) return;
      status.textContent = '読み込んでいます…';
      try {
        const res = await mergeBackup(ctx.db, parseBackup(await file.text()));
        status.textContent = `お酒 ${res.addedDrinks} 件・飲んだ記録 ${res.addedTastings} 件を追加しました。` +
          (res.skipped ? `${res.skipped} 件はすでにあるため（または紐づくお酒がないため）スキップしました。` : '');
        updateBackupBanner(ctx);
      } catch (err) {
        status.textContent = err.message;
      } finally {
        fileInput.value = '';
      }
    },
  });

  append(container,
    h('h1', {}, '設定'),
    h('section', { class: 'card' },
      h('h2', {}, 'バックアップ'),
      h('p', { class: 'muted' }, `記録はこのスマホのブラウザの中にだけ保存されています（お酒 ${drinks.length} 件・飲んだ記録 ${tastings.length} 件）。機種変更やデータ消去に備えて、ときどき書き出して Google ドライブなどに保存してください。`),
      h('p', {}, '最後のバックアップ: ', lastText),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'primary', onclick: exportBackup }, 'バックアップを書き出す'),
      ),
      h('h2', {}, 'バックアップを読み込む'),
      h('p', { class: 'muted' }, '今あるデータに追加します（置き換えはしません）。同じ記録は二重になりません。'),
      h('label', { class: 'field' }, 'バックアップファイルを選ぶ', fileInput),
      status,
    ),
    h('section', { class: 'card' },
      h('h2', {}, 'データの保護'),
      h('p', {}, persisted
        ? 'ブラウザに「このアプリのデータを自動で消さない」よう設定済みです。'
        : 'ブラウザの自動削除の対象外にはまだなっていません。ホーム画面に追加して使うと設定されやすくなります。'),
    ),
  );
}

export async function updateBackupBanner(ctx) {
  const banner = document.getElementById('banner');
  if (!banner) return;
  const [last, { drinks }] = await Promise.all([getMeta(ctx.db, LAST_BACKUP), getAllData(ctx.db)]);
  const show = needsBackupReminder(last ?? null, Date.now(), drinks.length > 0) && location.hash !== '#/settings';
  banner.hidden = !show;
  banner.replaceChildren(show
    ? h('span', {}, last ? '最後のバックアップから14日以上経っています。' : 'まだバックアップがありません。', ' ', h('a', { href: '#/settings' }, 'バックアップする'))
    : '');
}
