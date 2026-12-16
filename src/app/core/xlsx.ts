/* =====================================================
   Chhota .xlsx writer (ek sheet, koi library nahi).
   Cells hamesha text hote hain, isliye formula kabhi nahi chalta.
   ===================================================== */
export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// styles.xml ke cellXfs ka index
export const XlsxStyle = { title: 1, note: 2, head: 3, label: 4, text: 5, strong: 6 } as const;

export interface XlsxCell {
  text: string;
  style: number;
}

export interface XlsxSheet {
  name: string;
  widths: number[]; // har column ki chaudai (characters)
  rows: XlsxCell[][];
  freezeRows: number; // upar ki itni rows + pehla column scroll par ruke rahenge
}

const esc = (s: string): string =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '') // XML me allowed nahi
    .slice(0, 32000) // Excel ki cell limit 32767
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006';

const font = (size: number, color: string, bold = false) =>
  `<font>${bold ? '<b/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`;
const fill = (color: string) =>
  `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/></patternFill></fill>`;
const xf = (fontId: number, fillId: number, borderId: number, wrap: boolean, v = 'top') =>
  `<xf numFmtId="49" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" ` +
  `applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">` +
  `<alignment horizontal="left" vertical="${v}"${wrap ? ' wrapText="1" indent="1"' : ''}/></xf>`;
const side = (n: string) => `<${n} style="thin"><color rgb="FFD5DEEA"/></${n}>`;

const STYLES =
  `${HEAD}<styleSheet xmlns="${NS}"><fonts count="5">` +
  font(11, '1F2937') +
  font(18, '0F2A47', true) +
  font(10, '64748B') +
  font(12, 'FFFFFF', true) +
  font(11, '0F2A47', true) +
  `</fonts><fills count="4"><fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill>${fill('2A5B9D')}${fill('EAF1FA')}</fills>` +
  `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>` +
  `<border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border></borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  xf(1, 0, 0, false, 'center') +
  xf(2, 0, 0, false, 'center') +
  xf(3, 2, 1, true, 'center') +
  xf(4, 3, 1, true) +
  xf(0, 0, 1, true) +
  xf(4, 0, 1, true) +
  `</cellXfs></styleSheet>`;

// Text kitni lines lega (row ki height ke liye)
function lineCount(text: string, width: number): number {
  return text
    .split('\n')
    .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / Math.max(1, width - 3))), 0);
}

function sheetXml(s: XlsxSheet): string {
  const col = (i: number) => String.fromCharCode(65 + i); // 26 columns tak
  const cols = s.widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const rows = s.rows
    .map((cells, r) => {
      const lines = Math.max(
        1,
        ...cells.map((c, i) => (c.style <= XlsxStyle.note ? 1 : lineCount(c.text, s.widths[i]))),
      );
      const base = cells[0]?.style === XlsxStyle.title ? 30 : 0;
      const height = Math.min(409, Math.max(base, lines * 15.5 + 8)); // 409 = Excel ki limit
      const body = cells
        .map(
          (c, i) =>
            `<c r="${col(i)}${r + 1}" s="${c.style}" t="inlineStr"><is>` +
            `<t xml:space="preserve">${esc(c.text)}</t></is></c>`,
        )
        .join('');
      return `<row r="${r + 1}" ht="${height}" customHeight="1">${body}</row>`;
    })
    .join('');

  const cell = `B${s.freezeRows + 1}`;
  return (
    `${HEAD}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
    `<sheetViews><sheetView showGridLines="0" workbookViewId="0">` +
    `<pane xSplit="1" ySplit="${s.freezeRows}" topLeftCell="${cell}" activePane="bottomRight" state="frozen"/>` +
    `<selection pane="bottomRight" activeCell="${cell}" sqref="${cell}"/></sheetView></sheetViews>` +
    `<cols>${cols}</cols><sheetData>${rows}</sheetData>` +
    `<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`
  );
}

/* ---------- ZIP (bina compression) ---------- */
function crc32(data: Uint8Array): number {
  let crc = -1;
  for (const b of data) {
    crc ^= b;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const u16 = (n: number) => [n & 255, (n >>> 8) & 255];
  const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const [path, text] of files) {
    const name = enc.encode(path);
    const data = enc.encode(text);
    // version, flags, method, time, date (1 Jan 1980), crc, sizes, name length, extra length
    const info = [
      ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(33),
      ...u32(crc32(data)), ...u32(data.length), ...u32(data.length),
      ...u16(name.length), ...u16(0),
    ];
    const local = new Uint8Array([...u32(0x04034b50), ...info]);
    parts.push(local, name, data);
    central.push(
      new Uint8Array([
        ...u32(0x02014b50), ...u16(20), ...info,
        ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset),
      ]),
      name,
    );
    offset += local.length + name.length + data.length;
  }

  const size = central.reduce((n, p) => n + p.length, 0);
  const end = new Uint8Array([
    ...u32(0x06054b50), ...u16(0), ...u16(0),
    ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(offset), ...u16(0),
  ]);

  const out = new Uint8Array(offset + size + end.length);
  let pos = 0;
  for (const p of [...parts, ...central, end]) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

export function buildXlsx(sheet: XlsxSheet): Uint8Array<ArrayBuffer> {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip([
    [
      '[Content_Types].xml',
      `${HEAD}<Types xmlns="${PKG}/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    ],
    [
      '_rels/.rels',
      `${HEAD}<Relationships xmlns="${PKG}/relationships">` +
        `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>` +
        `<sheet name="${esc(sheet.name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `${HEAD}<Relationships xmlns="${PKG}/relationships">` +
        `<Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', sheetXml(sheet)],
  ]);
}
