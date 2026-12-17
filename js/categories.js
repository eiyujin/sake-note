// お酒の種類と、ポジショニングマップの軸ラベル
// x: 0=left, 100=right / y: 0=bottom, 100=top

export const CATEGORY_IDS = ['sake', 'beer', 'wine', 'whisky'];

export const CATEGORIES = {
  sake: {
    id: 'sake',
    label: '日本酒',
    axes: { x: { left: '甘口', right: '辛口' }, y: { bottom: '淡麗', top: '濃醇' } },
  },
  beer: {
    id: 'beer',
    label: 'ビール',
    axes: { x: { left: '軽い', right: '重い' }, y: { bottom: '苦味が弱い', top: '苦味が強い' } },
  },
  wine: {
    id: 'wine',
    label: 'ワイン',
    axes: { x: { left: '甘口', right: '辛口' }, y: { bottom: 'ライト', top: 'フルボディ' } },
  },
  whisky: {
    id: 'whisky',
    label: 'ウイスキー',
    axes: { x: { left: 'ライト', right: 'リッチ' }, y: { bottom: 'まろやか', top: 'スモーキー' } },
  },
};

export function getCategory(id) {
  return Object.hasOwn(CATEGORIES, id) ? CATEGORIES[id] : undefined;
}
