import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { transaction } from '../db.mjs';
import { request } from '../http.mjs';
import { normKey } from '../names.mjs';

// IRS Exempt Organizations Business Master File: sabhi tax-exempt organisations (mahine me ek baar badalti hai)
const FILES = [1, 2, 3, 4].map((n) => `https://www.irs.gov/pub/irs-soi/eo${n}.csv`);

const csvLine = (line) =>
  line.includes('"')
    ? [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"'))
    : line.split(',');

export async function importBmf({ db, log, meta }) {
  const heads = await Promise.all(FILES.map((url) => request(url, { method: 'HEAD' })));
  const version = heads.map((r) => r.headers.get('last-modified')).join('|');
  if (meta.get('bmf_version') === version) return 0;

  const rows = [];
  for (const url of FILES) {
    const res = await request(url, { timeout: 900_000 });
    let columns;
    for await (const line of createInterface({ input: Readable.fromWeb(res.body), crlfDelay: Infinity })) {
      const v = csvLine(line);
      if (!columns) {
        columns = Object.fromEntries(v.map((name, i) => [name.trim(), i]));
        for (const need of ['EIN', 'NAME', 'CITY', 'STATE', 'NTEE_CD', 'FOUNDATION', 'ASSET_AMT'])
          if (!(need in columns)) throw new Error(`BMF column missing: ${need}`);
        continue;
      }
      const get = (name) => (v[columns[name]] ?? '').trim();
      const ein = get('EIN');
      if (/^\d{9}$/.test(ein) && get('NAME'))
        rows.push([ein, get('NAME'), normKey(get('NAME'), get('STATE')), get('CITY'), get('STATE'), get('NTEE_CD'), get('FOUNDATION'), Number(get('ASSET_AMT')) || 0]);
    }
    log(`IRS list: ${rows.length} organisations`);
  }
  if (rows.length < 1_000_000) throw new Error('BMF looks incomplete, old list kept');

  const add = db.prepare('INSERT OR REPLACE INTO bmf VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  transaction(db, () => {
    db.exec('DELETE FROM bmf');
    for (const row of rows) add.run(...row);
  });
  meta.set('bmf_version', version);
  return rows.length;
}
