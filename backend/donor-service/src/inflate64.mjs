// IRS ki kuch zip files "Deflate64" (zip method 9) me hain, jo Node ka zlib nahi kholta.
// Ye normal inflate hi hai, bas length 285 aur distance 30/31 ke extra bits alag hain.

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 3];
const LEN_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 16];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 32769, 49153];
const DIST_BITS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function table(lengths) {
  const count = new Uint16Array(16);
  for (const n of lengths) count[n]++;
  count[0] = 0;
  const offset = new Uint16Array(16);
  for (let i = 1; i < 16; i++) offset[i] = offset[i - 1] + count[i - 1];
  const symbol = new Uint16Array(lengths.length);
  lengths.forEach((n, i) => n && (symbol[offset[n]++] = i));
  return { count, symbol };
}

export function inflate64(input, size) {
  const out = Buffer.allocUnsafe(size);
  let pos = 0;
  let at = 0;
  let hold = 0;
  let have = 0;

  const bits = (n) => {
    while (have < n) {
      if (at >= input.length) throw new Error('Deflate64: data ended early');
      hold += input[at++] * 2 ** have;
      have += 8;
    }
    const v = hold % 2 ** n;
    hold = Math.floor(hold / 2 ** n);
    have -= n;
    return v;
  };

  const decode = ({ count, symbol }) => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      if (!have) {
        if (at >= input.length) throw new Error('Deflate64: data ended early');
        hold = input[at++];
        have = 8;
      }
      code |= hold & 1;
      hold >>>= 1;
      have--;
      const n = count[len];
      if (code - n < first) return symbol[index + (code - first)];
      index += n;
      first = (first + n) << 1;
      code <<= 1;
    }
    throw new Error('Deflate64: bad code');
  };

  const fixed = [
    table([...Array(144).fill(8), ...Array(112).fill(9), ...Array(24).fill(7), ...Array(8).fill(8)]),
    table(Array(32).fill(5)),
  ];

  for (let last = 0; !last; ) {
    last = bits(1);
    const type = bits(2);

    if (type === 0) {
      hold = have = 0; // byte boundary
      const n = input.readUInt16LE(at);
      input.copy(out, pos, at + 4, at + 4 + n);
      at += 4 + n;
      pos += n;
      continue;
    }
    if (type === 3) throw new Error('Deflate64: bad block');

    let [lit, dist] = fixed;
    if (type === 2) {
      const nLit = bits(5) + 257;
      const nDist = bits(5) + 1;
      const nCode = bits(4) + 4;
      const lengths = Array(19).fill(0);
      for (let i = 0; i < nCode; i++) lengths[ORDER[i]] = bits(3);
      const codes = table(lengths);
      const all = [];
      while (all.length < nLit + nDist) {
        const s = decode(codes);
        if (s < 16) all.push(s);
        else {
          const value = s === 16 ? all.at(-1) : 0;
          const repeat = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
          for (let i = 0; i < repeat; i++) all.push(value);
        }
      }
      lit = table(all.slice(0, nLit));
      dist = table(all.slice(nLit, nLit + nDist));
    }

    for (;;) {
      const s = decode(lit);
      if (s < 256) out[pos++] = s;
      else if (s === 256) break;
      else {
        const length = LEN_BASE[s - 257] + bits(LEN_BITS[s - 257]);
        const d = decode(dist);
        const from = pos - DIST_BASE[d] - bits(DIST_BITS[d]);
        if (from < 0 || pos + length > size) throw new Error('Deflate64: bad distance');
        for (let i = 0; i < length; i++) out[pos + i] = out[from + i];
        pos += length;
      }
    }
  }
  if (pos !== size) throw new Error(`Deflate64: ${pos} bytes, expected ${size}`);
  return out;
}
