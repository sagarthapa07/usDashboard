import { open } from 'node:fs/promises';
import { crc32, inflateRawSync } from 'node:zlib';
import { bytes, request } from './http.mjs';
import { inflate64 } from './inflate64.mjs';

/* Zip ko do tarah se padh sakte hain, dono ka kaam ek jaisa:
   - remoteZip: poori file download kiye bina, sirf zaroori hissa (HTTP range)
   - localZip : disk par download ki hui file */
export async function remoteZip(url) {
  const head = await request(url, { method: 'HEAD' });
  return { size: Number(head.headers.get('content-length')), read: (a, n) => bytes(url, a, a + n - 1) };
}

export async function localZip(file) {
  const handle = await open(file);
  return {
    size: (await handle.stat()).size,
    read: async (a, n) => {
      const buffer = Buffer.allocUnsafe(n);
      const { bytesRead } = await handle.read(buffer, 0, n, a);
      return buffer.subarray(0, bytesRead);
    },
    close: () => handle.close(),
  };
}

const END = Buffer.from([0x50, 0x4b, 5, 6]);
const END64 = Buffer.from([0x50, 0x4b, 6, 6]);

// Zip ke andar ki files ki list
export async function entries(zip) {
  const tail = await zip.read(Math.max(0, zip.size - 65_600), Math.min(zip.size, 65_600));
  const end = tail.lastIndexOf(END);
  if (end < 0) throw new Error('Not a zip file');
  let length = tail.readUInt32LE(end + 12);
  let start = tail.readUInt32LE(end + 16);
  const end64 = tail.lastIndexOf(END64);
  if (end64 >= 0) {
    length = Number(tail.readBigUInt64LE(end64 + 40));
    start = Number(tail.readBigUInt64LE(end64 + 48));
  }

  const dir = await zip.read(start, length);
  const out = [];
  for (let p = 0; p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50; ) {
    const nameLength = dir.readUInt16LE(p + 28);
    const extraLength = dir.readUInt16LE(p + 30);
    const entry = {
      name: dir.toString('utf8', p + 46, p + 46 + nameLength),
      method: dir.readUInt16LE(p + 10),
      crc: dir.readUInt32LE(p + 16),
      size: dir.readUInt32LE(p + 20),
      fullSize: dir.readUInt32LE(p + 24),
      offset: dir.readUInt32LE(p + 42),
    };
    // 4 GB se bade zip: asli offset "zip64 extra" me hota hai
    if (entry.offset === 0xffffffff) {
      let x = p + 46 + nameLength;
      const stop = x + extraLength;
      while (x < stop && dir.readUInt16LE(x) !== 1) x += 4 + dir.readUInt16LE(x + 2);
      if (x < stop) entry.offset = Number(dir.readBigUInt64LE(x + 4));
    }
    out.push(entry);
    p += 46 + nameLength + extraLength + dir.readUInt16LE(p + 32);
  }
  return out;
}

// Ek file nikalo
export async function extract(zip, { offset, size, fullSize, method, crc }) {
  // 30 byte header + naam + extra (unki lambai header me likhi hoti hai)
  const block = await zip.read(offset, Math.min(zip.size - offset, 30 + 1024 + size));
  if (block.readUInt32LE(0) !== 0x04034b50) throw new Error('Bad zip entry');
  const start = 30 + block.readUInt16LE(26) + block.readUInt16LE(28);
  const data = block.subarray(start, start + size);

  let out;
  if (method === 0) out = data;
  else if (method === 8) out = inflateRawSync(data);
  else if (method === 9) out = inflate64(data, fullSize);
  else throw new Error(`Zip method ${method} not supported`);

  if (crc !== undefined && crc32(out) !== crc) throw new Error('Zip entry is damaged (CRC)');
  return out;
}
