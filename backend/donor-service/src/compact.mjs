import { transaction } from './db.mjs';

/* Pehle bade import ke baad ek baar. Ek donor ke saare awards disk par paas-paas aa jate hain,
   isliye page purani (HDD) disk par bhi jaldi khulta hai. File bhi chhoti hoti hai. */
export function compact(db) {
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'awards'").get();
  const indexes = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'awards' AND sql IS NOT NULL").all();
  const columns = db
    .prepare("SELECT name FROM pragma_table_info('awards') WHERE name <> 'id'")
    .all()
    .map((c) => c.name)
    .join(', ');

  transaction(db, () => {
    db.exec('ALTER TABLE awards RENAME TO awards_old');
    for (const { sql: text } of indexes) db.exec(`DROP INDEX ${text.match(/INDEX\s+(\w+)/i)[1]}`);
    db.exec(sql);
    db.exec(`INSERT INTO awards (${columns}) SELECT ${columns} FROM awards_old ORDER BY donor_id, amount_type, year, id`);
    db.exec('DROP TABLE awards_old');
    for (const { sql: text } of indexes) db.exec(text);
  });
  db.exec('VACUUM');
  db.exec('ANALYZE');
  return db.prepare('SELECT COUNT(*) n FROM awards').get().n;
}
