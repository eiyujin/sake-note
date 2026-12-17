// 画面づくりの小さな道具

// http/https 以外のリンク（javascript: など）は使わない
export function safeUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

// h('div', {class: 'x', onclick: fn}, 'text', child, [children])
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

// container.append と同じだが、null / false / 配列を h と同じように扱う
export function append(container, ...children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    container.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function stars(rating) {
  if (rating == null) return '★なし';
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

export function todayString() {
  return new Date().toLocaleDateString('sv-SE');
}
