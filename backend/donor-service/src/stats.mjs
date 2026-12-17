import { transaction } from './db.mjs';

// Har donor ke kul aankde, states aur areas. Sirf donor ki apni rakam ki kism (paid / obligated / awarded) jodi jati hai.
export function refreshStats(db) {
  transaction(db, () => {
    db.exec(`
      CREATE TEMP TABLE own AS
        SELECT a.donor_id, a.year, a.amount, a.award_date, a.category, r.state, r.kind
        FROM awards a
        JOIN donors d ON d.id = a.donor_id AND d.amount_type = a.amount_type
        JOIN recipients r ON r.id = a.recipient_id
        WHERE r.kind <> 'unitemized';
      CREATE INDEX temp.own_donor ON own(donor_id);

      DELETE FROM donor_states;
      INSERT INTO donor_states
        SELECT donor_id, state, COUNT(*), SUM(amount) FROM own WHERE state IS NOT NULL GROUP BY donor_id, state;

      DELETE FROM donor_areas WHERE donor_id IN (SELECT id FROM donors WHERE source = 'IRS_990PF');
      INSERT INTO donor_areas
        SELECT own.donor_id, own.category, COUNT(*)
        FROM own JOIN donors d ON d.id = own.donor_id AND d.source = 'IRS_990PF'
        WHERE own.category IS NOT NULL GROUP BY own.donor_id, own.category;

      UPDATE donors SET awards = 0, total = 0, first_year = NULL, last_year = NULL, active = 0, areas = '[]';
      UPDATE donors SET awards = s.n, total = s.total, first_year = s.a, last_year = s.b,
          latest_date = CASE WHEN source = 'IRS_990PF' THEN latest_date ELSE s.latest END
        FROM (SELECT donor_id, COUNT(*) n, SUM(amount) total, MIN(year) a, MAX(year) b, MAX(award_date) latest
              FROM own GROUP BY donor_id) s
        WHERE s.donor_id = donors.id;
      -- Agency tabhi dikhti hai jab saare saal aa chuke hon, adha data galat total dikhata
      UPDATE donors SET active = 1 WHERE id IN (SELECT donor_id FROM donor_states)
        AND (source <> 'USASPENDING' OR EXISTS (SELECT 1 FROM meta WHERE key = 'usaspending_synced'))
        AND (source <> 'NIH_REPORTER' OR EXISTS (SELECT 1 FROM meta WHERE key = 'nih_from'));
    `);

    // Card par wahi areas jinme kam se kam 5% kaam ho, zyada se zyada 5
    const areas = db.prepare('SELECT area, weight FROM donor_areas WHERE donor_id = ? ORDER BY weight DESC, area');
    const save = db.prepare('UPDATE donors SET areas = ? WHERE id = ?');
    const drop = db.prepare('DELETE FROM donor_areas WHERE donor_id = ? AND area = ?');
    for (const { id } of db.prepare('SELECT DISTINCT donor_id AS id FROM donor_areas').all()) {
      const list = areas.all(id);
      const all = list.reduce((n, a) => n + a.weight, 0);
      const main = list.filter((a, i) => i < 5 && a.weight >= all * 0.05);
      save.run(JSON.stringify(main.map((a) => a.area)), id);
      for (const a of list) if (!main.includes(a)) drop.run(id, a.area); // filter bhi inhi par chalta hai
    }
    db.exec('DROP TABLE temp.own');
  });
  db.exec('ANALYZE');
  return db.prepare('SELECT COUNT(*) n FROM donors WHERE active = 1').get().n;
}
