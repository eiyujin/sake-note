// 味の自動判定（ルール方式）。商品説明テキストから 0〜100 の2軸の値を推定する。
// x: 0=左ラベル, 100=右ラベル / y: 0=下ラベル, 100=上ラベル / null=判定できず

// 濃淡度の酸度係数。二次資料で 1.18 と 1.88 に分かれている。
// 定数 −68.54 と組み合わせると、1.88 なら日本酒度+3・酸度1.68 で中央（0）になり、一般的な酸度の範囲と合う。
// 1.18 だと中央が酸度2.68 になり、ほとんどの日本酒が淡麗側に寄るため、利用者の判断で 1.88 を採用。
export const RICH_ACID_COEF = 1.88;

const NUM = '[+-]?\\d+(?:\\.\\d+)?';

// ラベルと数値の間に入りうるもの: 空白・区切り記号・閉じ括弧・「(SMV)」のような短い注記
const SEP = '(?:[\\s:=は】」』\\])/・]|\\([^)]{0,10}\\))*';

// 全角→半角、各種マイナス記号と「▲」を '-' に、数字の前の「ー」も '-' に、「±」は外し、範囲記号を '~' にそろえる
function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/[−‐‑–—▲△]/g, '-')
    .replace(/ー(?=\d)/g, '-')
    .replace(/±/g, '')
    .replace(/[〜~]/g, '~');
}

const round3 = (v) => Math.round(v * 1000) / 1000;

function readNumber(text, labelPattern) {
  const re = new RegExp(`${labelPattern}${SEP}約?(${NUM})(?:\\s*~\\s*約?(${NUM}))?`);
  const m = text.match(re);
  if (!m) return null;
  const a = Number(m[1]);
  return round3(m[2] !== undefined ? (a + Number(m[2])) / 2 : a);
}

export function parseSakeNumbers(text) {
  const t = normalizeText(text);
  // 「日本酒度／酸度：+3／1.4」のようにまとめて書く形
  const combined = t.match(new RegExp(`日本酒度\\s*[/・]\\s*酸度${SEP}約?(${NUM})\\s*[/・]\\s*約?(${NUM})`));
  if (combined) return { smv: round3(Number(combined[1])), acidity: round3(Number(combined[2])) };
  return {
    smv: readNumber(t, '日本酒度'),
    acidity: readNumber(t, '(?<!アミノ)酸度'),
  };
}

// 佐藤信ら（醸協 69, 774, 1974）の換算式
export function sakeIndices(smv, acidity) {
  return {
    sweetDry: 193593 / (1443 + smv) - 1.16 * acidity - 132.57, // ＋が甘口
    richLight: 94545 / (1443 + smv) + RICH_ACID_COEF * acidity - 68.54, // ＋が濃醇
  };
}

const clamp = (v) => Math.min(100, Math.max(0, v));
const round1 = (v) => Math.round(v * 10) / 10;

// 種類ごとのキーワード表: [キーワード, 値]
const KEYWORDS = {
  sake: {
    x: [['大辛口', 90], ['超辛口', 90], ['やや辛口', 62], ['辛口', 75], ['中口', 50], ['やや甘口', 38], ['大甘口', 10], ['甘口', 25]],
    y: [['淡麗', 30], ['端麗', 30], ['すっきり', 35], ['スッキリ', 35], ['軽快', 35], ['濃醇', 72], ['濃厚', 75], ['芳醇', 65], ['旨口', 60]],
  },
  wine: {
    x: [['極甘口', 10], ['やや甘口', 38], ['甘口', 25], ['やや辛口', 62], ['極辛口', 90], ['辛口', 75]],
    y: [['ライトボディ', 25], ['ミディアムボディ', 50], ['フルボディ', 80], ['ミディアム', 50], ['ライト', 30], ['軽やか', 30], ['重厚', 80]],
  },
  beer: {
    x: [['ライト', 25], ['軽やか', 25], ['すっきり', 30], ['スッキリ', 30], ['爽快', 30], ['スタウト', 80], ['黒ビール', 70], ['濃厚', 80], ['重厚', 80], ['フルボディ', 80], ['コク', 65]],
    y: [['苦味が強い', 80], ['強い苦味', 80], ['苦味控えめ', 25], ['苦味が少ない', 25], ['苦味が弱い', 25], ['ホップの苦味', 70], ['IPA', 75]],
  },
  whisky: {
    x: [['ライト', 25], ['軽やか', 25], ['リッチ', 75], ['濃厚', 75], ['重厚', 75], ['フルボディ', 75], ['シェリー樽', 70]],
    y: [['ノンピート', 20], ['スモーキー', 80], ['ピート', 78], ['ヨード', 75], ['まろやか', 25], ['スムース', 30]],
  },
};

// 長いキーワードから順に照合し、照合した部分は消して二重に数えないようにする
function keywordScore(text, table) {
  let rest = text;
  const hits = [];
  for (const [word, value] of [...table].sort((a, b) => b[0].length - a[0].length)) {
    if (rest.includes(word)) {
      hits.push(value);
      rest = rest.split(word).join(' ');
    }
  }
  if (hits.length === 0) return null;
  return round1(hits.reduce((s, v) => s + v, 0) / hits.length);
}

export function estimateTaste(categoryId, text) {
  const t = normalizeText(text);
  const table = KEYWORDS[categoryId];
  if (!table) return { x: null, y: null };

  if (categoryId === 'sake') {
    const { smv, acidity } = parseSakeNumbers(t);
    if (smv !== null && acidity !== null) {
      const { sweetDry, richLight } = sakeIndices(smv, acidity);
      return {
        x: round1(clamp(50 - (sweetDry / 3) * 50)),
        y: round1(clamp(50 + (richLight / 3) * 50)),
      };
    }
  }

  let y = keywordScore(t, table.y);
  if (categoryId === 'beer') {
    const ibu = readNumber(t, 'IBU');
    if (ibu !== null) y = round1(clamp((ibu * 100) / 80));
  }
  return { x: keywordScore(t, table.x), y };
}
