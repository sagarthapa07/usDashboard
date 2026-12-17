// Badi CSV ko tukdon me padho. Quotes ke andar comma aur nayi line bhi sambhalta hai.
export async function* csvRows(stream) {
  let row = [];
  let cell = '';
  let quoted = false;
  let wasQuote = false; // quotes ke andar " aaya: agla akshar batayega ki "" hai ya band hua
  for await (const chunk of stream.setEncoding('utf8')) {
    for (let i = 0, start = 0; ; i++) {
      const c = i < chunk.length ? chunk[i] : null;
      if (wasQuote) {
        wasQuote = false;
        if (c === '"') {
          cell += '"';
          start = i + 1;
          continue;
        }
        if (c === null) {
          wasQuote = true;
          break;
        }
        quoted = false;
        start = i;
      }
      if (c === null) {
        cell += chunk.slice(start);
        break;
      }
      if (quoted) {
        if (c === '"') {
          cell += chunk.slice(start, i);
          wasQuote = true;
          start = i + 1;
        }
      } else if (c === '"') {
        quoted = true;
        start = i + 1;
      } else if (c === ',' || c === '\n') {
        cell += chunk.slice(start, i);
        row.push(c === '\n' ? cell.replace(/\r$/, '') : cell);
        cell = '';
        start = i + 1;
        if (c === '\n') {
          yield row;
          row = [];
        }
      }
    }
  }
  if (cell || row.length) yield [...row, cell];
}
