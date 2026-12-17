// 設定・バックアップ（Task 10 で実装）
import { append, h } from '../dom.js';

export async function renderSettings(container, ctx) {
  ctx.setTab('settings');
  append(container, h('h1', {}, '設定'), h('p', { class: 'muted' }, 'バックアップ機能は準備中です。'));
}

export async function updateBackupBanner() {}
