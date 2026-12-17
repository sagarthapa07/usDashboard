-- Donor = IRS private foundation (EIN se) ya federal agency / NIH institute (official code se)
CREATE TABLE IF NOT EXISTS donors (
  id             TEXT PRIMARY KEY,   -- ein-562618866 | agency-417-... | nih-NCI
  source         TEXT NOT NULL,      -- IRS_990PF | USASPENDING | NIH_REPORTER
  kind           TEXT NOT NULL,      -- Private Foundation | Federal Agency | NIH Institute
  name           TEXT NOT NULL,
  ein            TEXT,
  agency_code    TEXT,               -- Treasury toptier code / NIH IC code
  abbreviation   TEXT,
  parent_name    TEXT,
  city           TEXT,
  state          TEXT,
  website        TEXT,
  mission        TEXT,
  assets         REAL,
  assets_year    INTEGER,
  amount_type    TEXT NOT NULL,      -- page par yahi rakam jodi jati hai: paid | obligated | awarded
  accepts_applications INTEGER,      -- 1 haan, 0 sirf pehle se chuni organisations, NULL pata nahi
  application_info     TEXT,
  application_deadline TEXT,
  application_limits   TEXT,
  grants_gov_code      TEXT,
  latest_date    TEXT,               -- sabse nayi official filing / award ki tareekh
  -- neeche wale stats.mjs bharta hai
  areas          TEXT NOT NULL DEFAULT '[]',
  awards         INTEGER NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0,
  first_year     INTEGER,
  last_year      INTEGER,
  active         INTEGER NOT NULL DEFAULT 0   -- 1 = United States me grant diya hai
);
CREATE INDEX IF NOT EXISTS donors_active ON donors(active, latest_date);

CREATE TABLE IF NOT EXISTS donor_areas (
  donor_id TEXT NOT NULL, area TEXT NOT NULL, weight REAL NOT NULL,
  PRIMARY KEY (donor_id, area)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS donor_states (
  donor_id TEXT NOT NULL, state TEXT NOT NULL, awards INTEGER NOT NULL, total REAL NOT NULL,
  PRIMARY KEY (donor_id, state)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS recipients (
  id      INTEGER PRIMARY KEY,
  key     TEXT NOT NULL UNIQUE,      -- uei:X | ein:X | name:NORMALISED|ST
  norm    TEXT NOT NULL,             -- NORMALISED|ST (doosre source se milane ke liye)
  kind    TEXT NOT NULL,             -- org | individual | unitemized
  name    TEXT NOT NULL,
  city    TEXT,
  state   TEXT,                      -- US state code, warna NULL
  country TEXT,
  ein     TEXT,
  uei     TEXT
);
CREATE INDEX IF NOT EXISTS recipients_norm ON recipients(norm);

CREATE TABLE IF NOT EXISTS awards (
  id           INTEGER PRIMARY KEY,
  donor_id     TEXT NOT NULL,
  source_id    TEXT NOT NULL UNIQUE, -- official award id (dobara import par duplicate nahi banta)
  amount_type  TEXT NOT NULL,        -- paid | approved_future | obligated | awarded. Kabhi mix nahi hote
  amount       REAL NOT NULL,
  outlays      REAL,                 -- USAspending: asal me kitna nikla
  year         INTEGER NOT NULL,     -- IRS tax year / federal fiscal year
  award_date   TEXT,
  start_date   TEXT,
  end_date     TEXT,
  recipient_id INTEGER NOT NULL,
  title        TEXT,
  purpose      TEXT,
  category     TEXT,
  category_source TEXT,              -- NTEE | purpose | program | mechanism
  object_id    TEXT                  -- IRS filing
);
CREATE INDEX IF NOT EXISTS awards_donor ON awards(donor_id, amount_type, year);
CREATE INDEX IF NOT EXISTS awards_recipient ON awards(recipient_id);
CREATE INDEX IF NOT EXISTS awards_object ON awards(object_id) WHERE object_id IS NOT NULL;

-- Har 990-PF filing, aur uska total humare jod se milta hai ya nahi
CREATE TABLE IF NOT EXISTS filings (
  object_id   TEXT PRIMARY KEY,
  ein         TEXT NOT NULL,
  tax_period  TEXT NOT NULL,         -- YYYYMM
  submitted   TEXT,
  zip         TEXT, zip_offset INTEGER, zip_size INTEGER, full_size INTEGER, method INTEGER,
  status      TEXT NOT NULL DEFAULT 'pending', -- pending | done | superseded | error
  error       TEXT,
  tax_year    INTEGER,
  reported_paid   REAL, itemized_paid   REAL, unitemized_paid REAL,
  reported_future REAL, itemized_future REAL
);
CREATE INDEX IF NOT EXISTS filings_ein ON filings(ein, tax_period);

-- IRS Business Master File: foundations ki list, aur recipients ka EIN + NTEE category
CREATE TABLE IF NOT EXISTS bmf (
  ein TEXT PRIMARY KEY, name TEXT NOT NULL, norm TEXT NOT NULL,
  city TEXT, state TEXT, ntee TEXT, foundation TEXT, assets REAL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS bmf_norm ON bmf(norm);

CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY, source TEXT NOT NULL, started TEXT NOT NULL, finished TEXT,
  ok INTEGER, records INTEGER, message TEXT
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
