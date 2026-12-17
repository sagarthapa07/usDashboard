# Donor service

Donor Search aur Donor Award History page ka backend. Asli data official sarkari sources se laata hai,
apne database me rakhta hai, aur Angular ko JSON API deta hai.

| Source | Kya milta hai | Rakam ki kism |
|---|---|---|
| IRS Form 990-PF XML | Private foundations (EIN se) aur unke grants | `paid` (line 3a), `approved_future` (line 3b) |
| IRS Business Master File | Foundations ki list, recipients ka EIN aur NTEE category | – |
| USAspending.gov | Federal agencies ke grants (contracts nahi) | `obligated`, aur alag se `outlays` |
| NIH RePORTER | NIH ke 25 institutes ke grants | `awarded` |
| Grants.gov / Simpler.Grants.gov | Agency ke funding areas aur abhi khule grants | – |

Ye chaaron rakam **kabhi ek saath nahi jodi jati**. NIH ke grants sirf NIH RePORTER se aate hain
(USAspending se nahi), taaki do baar na gine jayein.

## Chalana

Node 22.13 ya naya chahiye. Koi npm package nahi hai, isliye `npm install` ki zaroorat nahi.

```powershell
cd backend/donor-service
copy .env.example .env
npm run sync
npm run sync -- compact
npm start
```

- `.env` me `DB_FILE` ko **SSD** wali drive par rakho (lagbhag 2 GB). HDD par pehla import bahut dheema hai.
- `npm run sync` pehli baar 1-2 ghante leta hai. Beech me band ho jaye to dobara chala do, jahan ruka tha wahin se aage badhta hai.
- USAspending har saal ki ek file banakar deta hai (10-30 minute). Unki search API se hazaron page nahi maangte,
  kyunki wo server ko kuch der ke liye block kar deti hai (403). Saare saal aane tak agencies website par nahi dikhti.
- `npm start` ke baad http://localhost:4300/api/health kholkar dekh lo.
- Roz ke kaam me project ke root se `npm start` kaafi hai: Angular aur ye API dono ek saath chalte hain.
  (`ng serve` sirf Angular chalata hai.)
- Sirf ek source: `npm run sync -- irs` (ya `bmf`, `usaspending`, `nih`, `interests`, `stats`).
- Tests: `npm test`

## Apne aap update

Server chalta rahe to har `SYNC_EVERY_HOURS` (24) ghante me khud sync karta hai. Baad ke sync chhote hote hain:
IRS ki sirf nayi filings, NIH ke sirf pichle do saal, aur USAspending ke badle hue awards (hafte me ek baar, har 90 din me poora).
Server ki jagah Windows Task Scheduler / cron se chalana ho to `.env` me `SYNC_EVERY_HOURS=0` karo aur
roz `npm run sync` chalao.

## Live karna

`npm run live` (project ke root se) `dist/live` me sab kuch bana deta hai: website, ye service database ke saath,
aur har step `KAISE-KAREIN.txt` me. Haath se karna ho to:

1. Is folder ko server par rakho, `.env` banao, `ALLOWED_ORIGINS` me website ka pata daalo.
2. Windows par `install-windows.ps1` ise boot ke saath chalu karta hai. Linux par systemd ya pm2.
3. Website ke domain ka `/donor-api/...` is service ke `http://127.0.0.1:4300/api/...` par bhejo.
   IIS ka rule `deployment/iis/web.config` me bana hua hai.
4. `.env` me `PUBLIC_URL` = bahar ka pata (CSV ke links ke liye), `LOG_FILE` = log kahan likhe.

## Settings (.env)

`IRS_FOUNDATION_LIMIT` = asset ke hisaab se kitni badi foundations (2000). `0` = sabhi (1 lakh+, 25 GB se zyada download).
`SIMPLER_GRANTS_API_KEY` optional hai, na ho to Grants.gov ki bina-key wali official API chalti hai.
API key sirf yahan rehti hai, frontend me kabhi nahi.

## Data ki jaanch

- IRS: har filing me humara jod us form par likhe total (`TotalGrantOrContriPdDurYrAmt`) se milaya jata hai, page par "Matches" dikhta hai.
  "See attached" jaisi bina-list wali rakam kul me nahi jodi jati, alag batayi jati hai.
- USAspending: file ki ginti unke official count se milni chahiye, warna wo saal dobara aata hai.
- Baad me sudhaari gayi (amended) 990-PF purani ki jagah le leti hai.

## Database (src/schema.sql)

`donors`, `awards`, `recipients`, `filings` (har 990-PF aur uske total ki jaanch), `bmf` (IRS list),
`donor_areas`, `donor_states` (filters ke liye), `sync_runs` (har sync ka nateeja).

Recipient ki pehchan: UEI, warna EIN, warna naam + state. 990-PF me recipient ka EIN nahi hota, isliye IRS list me
naam + state se milate hain aur tabhi maante hain jab bilkul ek hi organisation mile.
Vyaktiyon (scholarship wagairah) ke naam aur shehar save nahi karte.

## API

| | |
|---|---|
| `GET /api/donors` | `q, state, focus, area, ids, sort, page, pageSize` |
| `GET /api/donors/facets` | Filters ki list |
| `GET /api/donors/:id` | Profile, milte-julte donors, filings ki jaanch |
| `GET /api/donors/:id/analytics` | `type, from, to` |
| `GET /api/donors/:id/awards` | `q, year, state, category, min, max, sort, dir, page, pageSize` |
| `GET /api/donors/:id/awards.csv` | Wahi filter, saare record |
| `GET /api/donors/:id/recipients/:recipientId` | Is donor se aur doosron se mila paisa |
| `GET /api/donors/:id/opportunities` | Abhi khule grants |
| `GET /api/awards/:id` | Ek award + official API se live jaankari |
| `GET /api/filings/:objectId.xml` | IRS ki asli XML filing |
