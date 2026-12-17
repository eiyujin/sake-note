// バックアップの書き出し・読み込み（マージ）・通知判定
import { getDrink, getTasting, putDrink, putTasting } from './db.js';

const APP = 'osake-log';
const VERSION = 1;
const DAY = 24 * 60 * 60 * 1000;

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}

function dataUrlToBlob(url) {
  const m = /^data:([^;]*);base64,(.*)$/.exec(url);
  if (!m) throw new Error('バックアップの写真データが壊れています');
  const binary = atob(m[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: m[1] });
}

export async function serializeBackup({ drinks, tastings }) {
  const outTastings = await Promise.all(
    tastings.map(async (t) => ({ ...t, photo: t.photo ? await blobToDataUrl(t.photo) : null })),
  );
  return JSON.stringify({ app: APP, version: VERSION, exportedAt: Date.now(), drinks, tastings: outTastings });
}

export function parseBackup(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('バックアップファイルを読み取れませんでした');
  }
  if (json?.app !== APP) throw new Error('このアプリのバックアップファイルではありません');
  if (json.version !== VERSION) throw new Error('対応していないバージョンのバックアップです');
  if (!Array.isArray(json.drinks) || !Array.isArray(json.tastings)) {
    throw new Error('バックアップファイルの中身が壊れています');
  }
  return {
    drinks: json.drinks,
    tastings: json.tastings.map((t) => ({ ...t, photo: t.photo ? dataUrlToBlob(t.photo) : null })),
  };
}

// 既存IDはスキップ。どのお酒にも紐づかない飲んだ回もスキップ。
export async function mergeBackup(db, { drinks, tastings }) {
  let addedDrinks = 0;
  let addedTastings = 0;
  let skipped = 0;
  for (const d of drinks) {
    if (await getDrink(db, d.id)) {
      skipped++;
    } else {
      await putDrink(db, d);
      addedDrinks++;
    }
  }
  for (const t of tastings) {
    if ((await getTasting(db, t.id)) || !(await getDrink(db, t.drinkId))) {
      skipped++;
    } else {
      await putTasting(db, t);
      addedTastings++;
    }
  }
  return { addedDrinks, addedTastings, skipped };
}

// Android Chrome の共有は .json を受け付けないため、中身は JSON のまま .txt（text/plain）にする
export function backupFile(text, date = new Date()) {
  const stamp = date.toLocaleDateString('sv-SE').replaceAll('-', '');
  return new File([text], `osake-log-${stamp}.txt`, { type: 'text/plain' });
}

export function needsBackupReminder(lastBackupAt, now, hasData, days = 14) {
  if (!hasData) return false;
  if (lastBackupAt == null) return true;
  return now - lastBackupAt >= days * DAY;
}
