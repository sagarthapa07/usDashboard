// 990-PF ki files 7 MB tak ki hoti hain. Poora tree banane ki jagah sirf zaroori tags nikalte hain.

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, e) => {
    if (e[0] !== '#') return ENTITY[e] ?? all;
    const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : all;
  });

// <Tag ...>andar ka sab</Tag>, har baar ka. Ek hi naam ka tag apne andar nahi aata (990-PF me)
export function* blocks(xml, tag) {
  const close = `</${tag}>`;
  for (let at = 0; ; ) {
    const start = xml.indexOf(`<${tag}`, at);
    if (start < 0) return;
    const after = xml.charCodeAt(start + tag.length + 1);
    const open = xml.indexOf('>', start);
    if (open < 0) return;
    // "<Amt" dhoondhte hue "<AmtPaid" na mil jaye
    if (after !== 62 && after !== 32 && after !== 47 && after > 32) {
      at = start + tag.length;
      continue;
    }
    if (xml[open - 1] === '/') {
      at = open;
      continue;
    }
    const end = xml.indexOf(close, open);
    if (end < 0) return;
    yield xml.slice(open + 1, end);
    at = end + close.length;
  }
}

export const block = (xml, tag) => blocks(xml, tag).next().value ?? '';

// Tag ka text, saaf kiya hua. Na ho to ''
export const text = (xml, tag) => decode(block(xml, tag).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export const amount = (xml, tag) => {
  const t = text(xml, tag);
  return t === '' || isNaN(Number(t)) ? null : Number(t);
};

// true / 1 / X = haan
export const flag = (xml, tag) => /^(true|1|x)$/i.test(text(xml, tag));
