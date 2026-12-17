import { STATE_NAMES } from './names.mjs';

export const FEDERAL = 'Federal Government'; // "Donor State" filter me agencies ka naam
const OUTSIDE = 'OUTSIDE'; // recipient United States ke bahar / state pata nahi
const UNCLASSIFIED = 'NONE';

const CODE = Object.fromEntries(Object.entries(STATE_NAMES).map(([code, name]) => [name, code]));
const marks = (list) => list.map(() => '?').join(', ');
const like = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export function createQueries(db) {
  const cache = new Map();
  const sql = (text) => cache.get(text) ?? cache.set(text, db.prepare(text)).get(text);

  /* ---------- Donors ---------- */
  const donorJson = (d) => ({
    id: d.id, kind: d.kind, name: d.name, ein: d.ein, agencyCode: d.agency_code, abbreviation: d.abbreviation,
    parent: d.parent_name, city: d.city, state: d.state, website: d.website, mission: d.mission,
    assets: d.assets, assetsYear: d.assets_year, areas: JSON.parse(d.areas), latestDate: d.latest_date,
    amountType: d.amount_type, awards: d.awards, total: d.total, firstYear: d.first_year, lastYear: d.last_year,
    acceptsApplications: d.accepts_applications === null ? null : !!d.accepts_applications,
    applicationInfo: d.application_info, applicationDeadline: d.application_deadline, applicationLimits: d.application_limits,
    hasOpportunities: !!d.grants_gov_code,
  });

  const SORTS = {
    newest: 'd.latest_date DESC, d.name',
    az: 'd.name COLLATE NOCASE, d.id',
    za: 'd.name COLLATE NOCASE DESC, d.id',
    country: 'd.state IS NULL, d.state, d.name COLLATE NOCASE',
  };

  function donors({ q, states, focus, areas, ids, sort, page, pageSize }) {
    const where = ['d.active = 1'];
    const args = [];
    for (const word of q.split(/\s+/).filter(Boolean).slice(0, 8)) {
      const digits = word.replace(/-/g, '');
      where.push(`(d.name LIKE ? ESCAPE '\\' OR d.areas LIKE ? ESCAPE '\\' OR d.city LIKE ? ESCAPE '\\'
        OR d.parent_name LIKE ? ESCAPE '\\' OR d.abbreviation = ? COLLATE NOCASE OR d.ein = ?)`);
      args.push(like(word), like(word), like(word), like(word), word, digits);
    }
    if (states.length) {
      const codes = states.map((s) => CODE[s]).filter(Boolean);
      const parts = [];
      if (codes.length) parts.push(`d.state IN (${marks(codes)})`);
      if (states.includes(FEDERAL)) parts.push("d.source <> 'IRS_990PF'");
      where.push(parts.length ? `(${parts.join(' OR ')})` : '0');
      args.push(...codes);
    }
    if (focus.length) {
      where.push(`EXISTS (SELECT 1 FROM donor_states s WHERE s.donor_id = d.id AND s.state IN (${marks(focus)}))`);
      args.push(...focus.map((s) => CODE[s] ?? ''));
    }
    if (areas.length) {
      where.push(`EXISTS (SELECT 1 FROM donor_areas x WHERE x.donor_id = d.id AND x.area IN (${marks(areas)}))`);
      args.push(...areas);
    }
    if (ids) {
      where.push(ids.length ? `d.id IN (${marks(ids)})` : '0');
      args.push(...ids);
    }
    const from = `FROM donors d WHERE ${where.join(' AND ')}`;
    const total = db.prepare(`SELECT COUNT(*) n ${from}`).get(...args).n;
    const rows = db
      .prepare(`SELECT d.* ${from} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
      .all(...args, pageSize, (page - 1) * pageSize);
    return { total, page, pageSize, items: rows.map(donorJson) };
  }

  function facets() {
    const named = (rows) => rows.map((r) => STATE_NAMES[r.state]).filter(Boolean).sort();
    return {
      states: [
        FEDERAL,
        ...named(sql('SELECT DISTINCT state FROM donors WHERE active = 1 AND state IS NOT NULL').all()),
      ],
      focus: named(sql('SELECT DISTINCT state FROM donor_states WHERE donor_id IN (SELECT id FROM donors WHERE active = 1)').all()),
      areas: sql('SELECT DISTINCT area FROM donor_areas WHERE donor_id IN (SELECT id FROM donors WHERE active = 1) ORDER BY area').all().map((r) => r.area),
      updated: sql("SELECT MAX(finished) t FROM sync_runs WHERE ok = 1 AND source = 'stats'").get().t,
    };
  }

  const donorRow = (id) => sql('SELECT * FROM donors WHERE id = ? AND active = 1').get(id);

  function donor(id) {
    const d = donorRow(id);
    if (!d) return null;
    const similar = sql(
      `SELECT o.id, o.name, o.kind, o.city, o.state, COUNT(*) AS common
       FROM donor_areas mine JOIN donor_areas x ON x.area = mine.area AND x.donor_id <> mine.donor_id
       JOIN donors o ON o.id = x.donor_id AND o.active = 1
       WHERE mine.donor_id = ? GROUP BY o.id
       ORDER BY common DESC, o.source = ? DESC, o.state IS ? DESC, o.total DESC LIMIT 3`,
    ).all(id, d.source, d.state);
    const types = sql(
      `SELECT a.amount_type AS type, MIN(a.year) AS firstYear, MAX(a.year) AS lastYear, COUNT(*) AS awards
       FROM awards a
       WHERE a.donor_id = ? AND a.recipient_id IS NOT (SELECT id FROM recipients WHERE key = 'unitemized')
       GROUP BY a.amount_type`,
    ).all(id);
    types.sort((a, b) => (b.type === d.amount_type) - (a.type === d.amount_type));
    // Foundation ki har filing: IRS form par likha total aur humara jod
    const filings = d.ein
      ? sql(
          `SELECT object_id AS objectId, tax_year AS year, tax_period AS period, submitted,
                  reported_paid AS reported, itemized_paid AS itemized, unitemized_paid AS unitemized
           FROM filings WHERE ein = ? AND status = 'done' ORDER BY tax_period DESC`,
        ).all(d.ein)
      : [];
    return { ...donorJson(d), similar, types, filings };
  }

  /* ---------- Award history ---------- */
  const HISTORY = `FROM awards a JOIN recipients r ON r.id = a.recipient_id
    WHERE a.donor_id = ? AND a.amount_type = ? AND a.year BETWEEN ? AND ?`;

  // Ek hi baar saare awards padhkar sab aankde (bade donor ke 2 lakh+ awards hote hain)
  function analytics(id, { type, from, to }) {
    const rows = sql(
      `SELECT a.year, a.amount, a.outlays, a.category, a.recipient_id AS rid, r.state, r.kind
       FROM awards a JOIN recipients r ON r.id = a.recipient_id
       WHERE a.donor_id = ? AND a.amount_type = ? AND a.year <= ?`,
    ).iterate(id, type, to);

    const amounts = [];
    const years = new Map();
    const states = new Map();
    const categories = new Map();
    const seen = new Map(); // recipient -> pehla saal, ya 0 agar 2+ saal
    const inRange = new Set();
    const add = (map, key, amount) => {
      const x = map.get(key);
      if (x) {
        x.awards++;
        x.total += amount;
      } else map.set(key, { awards: 1, total: amount });
    };
    let total = 0;
    let outlays = null;
    let unitemized = 0;
    let individuals = 0;

    for (const r of rows) {
      const chosen = r.year >= from;
      if (r.kind === 'unitemized') {
        if (chosen) unitemized += r.amount; // "See attached" wali rakam: kul me nahi jodi, alag batate hain
        continue;
      }
      if (r.kind === 'org') {
        // Repeat = is donor se 2 ya zyada alag saal me award mila (chune hue aakhri saal tak)
        const first = seen.get(r.rid);
        if (first === undefined) seen.set(r.rid, r.year);
        else if (first !== r.year) seen.set(r.rid, 0);
        if (chosen) inRange.add(r.rid);
      } else if (chosen) individuals++;
      if (!chosen) continue;
      amounts.push(r.amount);
      total += r.amount;
      if (r.outlays !== null) outlays = (outlays ?? 0) + r.outlays;
      add(years, r.year, r.amount);
      add(states, r.state ?? OUTSIDE, r.amount);
      add(categories, r.category ?? UNCLASSIFIED, r.amount);
    }

    const sorted = Float64Array.from(amounts).sort();
    const n = sorted.length;
    let repeat = 0;
    for (const rid of inRange) if (seen.get(rid) === 0) repeat++;

    const edge = (amount) =>
      sql(
        `SELECT a.amount, a.year, r.name, r.id AS recipientId, r.kind ${HISTORY} AND r.kind <> 'unitemized' AND a.amount = ?
         ORDER BY a.id LIMIT 1`,
      ).get(id, type, from, to, amount) ?? null;
    const list = (map, key) => [...map].map(([k, v]) => ({ [key]: k, ...v }));
    const big = (a, b) => b.total - a.total;

    return {
      type, from, to, awards: n, total, outlays,
      average: n ? total / n : null,
      median: n ? (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2 : null,
      recipients: inRange.size, individuals,
      largest: n ? edge(sorted[n - 1]) : null,
      smallest: n ? edge(sorted[0]) : null,
      repeat, firstTime: inRange.size - repeat,
      years: list(years, 'year').sort((a, b) => a.year - b.year),
      states: list(states, 'state').sort(big),
      categories: list(categories, 'category').sort(big),
      unitemized,
    };
  }

  const AWARD_SORTS = {
    name: 'r.name COLLATE NOCASE', state: "COALESCE(r.state, 'ZZ')", year: 'a.year', amount: 'a.amount',
    category: "COALESCE(a.category, 'zzz')",
  };

  function awardFilter(id, f) {
    let where = `${HISTORY} AND r.kind <> 'unitemized'`;
    const args = [id, f.type, f.from, f.to];
    const add = (text, ...values) => {
      where += ` AND ${text}`;
      args.push(...values);
    };
    if (f.q) {
      const q = like(f.q);
      add("(r.name LIKE ? ESCAPE '\\' OR a.title LIKE ? ESCAPE '\\' OR a.purpose LIKE ? ESCAPE '\\')", q, q, q);
    }
    if (f.year) add('a.year = ?', f.year);
    if (f.state) f.state === OUTSIDE ? add('r.state IS NULL') : add('r.state = ?', f.state);
    if (f.category) f.category === UNCLASSIFIED ? add('a.category IS NULL') : add('a.category = ?', f.category);
    if (f.min !== null) add('a.amount >= ?', f.min);
    if (f.max !== null) add('a.amount <= ?', f.max);
    return { where, args, order: `${AWARD_SORTS[f.sort]} ${f.dir === 'asc' ? 'ASC' : 'DESC'}, a.amount DESC, a.id` };
  }

  const COLUMNS = `a.id, a.source_id, a.object_id, a.amount_type AS type, a.amount, a.outlays, a.year, a.award_date AS awardDate,
    a.start_date AS startDate, a.end_date AS endDate, a.title, a.purpose, a.category, a.category_source AS categorySource,
    r.id AS recipientId, r.name, r.kind, r.city, r.state, r.country, r.ein, r.uei`;

  // Official record ka link. IRS ki akeli filing ka link IRS nahi deta, isliye hum wahi file IRS se lakar dikhate hain.
  function awardJson({ source_id, object_id, ...a }) {
    const officialId = source_id.slice(4);
    const source = source_id.slice(0, 3);
    return {
      ...a,
      officialId: source === 'IRS' ? object_id : officialId,
      source: { IRS: 'IRS Form 990-PF', USA: 'USAspending.gov', NIH: 'NIH RePORTER' }[source],
      sourceUrl:
        source === 'USA' ? `https://www.usaspending.gov/award/${encodeURIComponent(officialId)}`
        : source === 'NIH' ? `https://reporter.nih.gov/project-details/${officialId}`
        : `/filings/${object_id}.xml`,
    };
  }

  function awards(id, f) {
    const { where, args, order } = awardFilter(id, f);
    const t = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(a.amount), 0) sum ${where}`).get(...args);
    const rows = db
      .prepare(`SELECT ${COLUMNS} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...args, f.pageSize, (f.page - 1) * f.pageSize);
    return { total: t.n, amount: t.sum, page: f.page, pageSize: f.pageSize, items: rows.map(awardJson) };
  }

  function* awardRows(id, f) {
    const { where, args, order } = awardFilter(id, f);
    for (const row of db.prepare(`SELECT ${COLUMNS} ${where} ORDER BY ${order}`).iterate(...args)) yield awardJson(row);
  }

  const award = (id) => {
    const row = sql(`SELECT ${COLUMNS}, a.donor_id AS donorId FROM awards a JOIN recipients r ON r.id = a.recipient_id WHERE a.id = ?`).get(id);
    return row ? awardJson(row) : null;
  };

  /* ---------- Ek recipient: is donor se, aur baaki donors se ---------- */
  function recipient(donorId, recipientId) {
    const r = sql('SELECT * FROM recipients WHERE id = ?').get(recipientId);
    if (!r || r.kind === 'unitemized') return null;
    const own = sql(
      `SELECT ${COLUMNS} FROM awards a JOIN recipients r ON r.id = a.recipient_id
       WHERE a.recipient_id = ? AND a.donor_id = ? ORDER BY a.year DESC, a.amount DESC LIMIT 200`,
    ).all(recipientId, donorId);
    if (!own.length) return null;

    // Naam chhupe hue vyakti alag-alag log hain, unki history nahi jodte
    const isOrg = r.kind === 'org';
    const totals = isOrg
      ? sql(
          `SELECT amount_type AS type, COUNT(*) awards, SUM(amount) total, MIN(year) firstYear, MAX(year) lastYear
           FROM awards WHERE recipient_id = ? AND donor_id = ? GROUP BY amount_type ORDER BY amount_type = 'approved_future'`,
        ).all(recipientId, donorId)
      : [];
    const others = isOrg
      ? sql(
          `SELECT d.id, d.name, d.kind, a.amount_type AS type, COUNT(*) awards, SUM(a.amount) total,
                  MIN(a.year) firstYear, MAX(a.year) lastYear, MAX(r.id = ?) AS exact
           FROM recipients r JOIN awards a ON a.recipient_id = r.id JOIN donors d ON d.id = a.donor_id
           WHERE (r.id = ? OR (r.norm = ? AND ? IS NOT NULL AND r.kind = 'org')) AND a.donor_id <> ? AND d.active = 1
           GROUP BY d.id, a.amount_type ORDER BY total DESC LIMIT 50`,
        ).all(recipientId, recipientId, r.norm, r.state, donorId)
      : [];
    return {
      id: r.id, name: r.name, kind: r.kind, city: r.city, state: r.state, country: r.country, ein: r.ein, uei: r.uei,
      totals,
      awards: (isOrg ? own : []).map(awardJson),
      // exact = wahi UEI / EIN; warna naam aur state se milaya hua
      others: others.map((o) => ({ ...o, exact: !!o.exact && !!(r.ein || r.uei) })),
    };
  }

  const filing = (objectId) => sql("SELECT * FROM filings WHERE object_id = ? AND status = 'done'").get(objectId);

  const status = () => ({
    donors: sql('SELECT COUNT(*) n FROM donors WHERE active = 1').get().n,
    sources: sql(
      `SELECT source, MAX(CASE WHEN ok = 1 THEN finished END) AS lastSuccess FROM sync_runs GROUP BY source`,
    ).all(),
  });

  return { donors, facets, donorRow, donor, analytics, awards, awardRows, award, recipient, filing, status };
}
