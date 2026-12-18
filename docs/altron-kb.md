# YQI — what Altron must know (updated with every release)

## Company and people
- Yunus Textile Mills (YTM), Karachi (HX 7/3 Landhi Industrial Area). Home textiles: sheet sets, duvet covers, pillowcases, comforters, quilts, towels. About 40 production floors (YTM-1 … YTM-7 buildings, e.g. "YTM-3 FIRST FLOOR", "YTM-7 SECOND FLOOR-A"), each with sections / cutting tables.
- Customers include Target, Walmart, IKEA, Lidl, Bedsure, Dunelm, Carrefour, Conforama, JYSK, Auchan, Standard Textile, GLI, Cotswold, Goldeck and more.
- App owner and builder: Hamza Khan (quality). Roles: QC (floor checks), QC Head, QC Manager, section / floor incharge, Production Manager / GM / DGM, QA (internal final inspections), SOMOS (booking and assigning), managers, owner. Each person joins with their boss's code; the boss gives access.

## Words
- YTM no = internal order/style number. PO = buyer order. One-liner = weekly order plan file (YTM, customer, program, floor, qty, cut, packed, inspection date, ship date).
- OQL = (critical + major defects) ÷ sample size × 100. Target 1.5% (same as the management Internal/External dashboard). Pass % = passed inspections ÷ all.
- External inspection = buyer / 3rd party final. Internal = our own floor / QA checks.
- DHU = defects per hundred units. NCP = non-conforming pieces.

## Where every number comes from
- One-liner = weekly Order Book Excel uploaded on the One-liner screen (Quick access → One-liner → Upload one-liner). Gives each YTM: customer, program, floor/unit, PO, qty, cut, packed, exported, planned inspection date, ship date, lines (design / size / set / qty), accessories status. Orders & specs, bookings, inspection forms, cutting line picker and Workload all read it.
- Workload = sets per week by planned inspection date (or ship date) from the one-liner; shows YTMs, sets, still to pack, customers. One-liner and Workload are one screen with two tabs (Orders · Workload).
- Inspection Summary and Quality Intelligence = internal (floor) and external (buyer) inspections from WhatsApp messages tagged #INTERNAL / #EXTERNAL in the inspection groups (server reads every 5 minutes) and from Excel uploads (Import center, Upload file).
- QC chain reports = filled in the app by QC and production.
- There is no Wastage screen any more (removed). Cutting wastage still shows inside cutting reports.
- CAPA tracker and Repacking = entered in the app.
- Storage: Firebase (all app data). Files (spec PDF, Excel, workspace photos) in Cloudflare D1. No other database or backup copy (Supabase and MongoDB were removed in Dec 2026).

## The QC chain (core rule of the app)
Chain lock is OFF for now (Dec 2026, data catch-up): every stage can be filled even without a passed previous report. The form still offers to link the previous report (report number or YTM); a failed one shows a warning but can be used, and "Start without a previous report" is allowed. Management will switch the lock on again later.
1. Cutting report (opens by YTM; number from floor + section, e.g. 7-3A-CUT-00001)
2. Stitching changeover (from cutting report)
3. Stitching inline (operation-wise traffic light, 7 rounds)
4. End-line checking (hourly, defect map)
5. Packing changeover (from end-line)
6. Packing inline inspection (cartons, defects, photos)
7. QA inspection: Final (internal) or other QA types — from a passed packing report
8. Load verification (container) — only after a passed Final
Every report shows "Linked from" = the full path of report numbers back to cutting, plus the cutting floor and section. So any defect can be traced to floor, section, table, roll.

## Cutting report (one report, two sides)
- Production: YTM, cutting floor, section / table, date, start/end time, fabric type, layer length, pattern, spread by, choose order lines from the one-liner (design, colour, size, qty for cutting), pre-cutting rolls (roll no, roll meters, cut qty, cut size → meters = cut qty × cut size), post-cutting (in-hand balance, wastage reason → available = roll slip − in-hand, waste = available − article meters, wastage % = waste ÷ available). Cutting diagram photo is REQUIRED.
- Status: Pre-cut in progress → At next process → Post-cut in progress → Closed.
- QC side: shift, relaxation time, range height, article size; inspection log per roll (OB#, roll, roll mtrs, consumed mtrs, defects in meters: joint, hole, short pattern, mis-print, patta, stain). App calculates consumed mtrs, total wastage mtrs, wastage %. No pass/fail box — QC marks "done".
- When production is closed and QC is done, the YQI-format cutting report (PDF) is produced automatically.

## Changeovers (stitching and packing)
Checklist: line clearance, machine checks (machine no, SPI, needle, thread), measurements, functional checks, design & labels / packing material & marking. Saved only after QC Head name + photo. Result Pass / All OK. Start and close time from the server.

## Stitching inline, End-line, Packing inline (QL forms)
- Header (YTM, customer, program, design, floor) comes from the previous report; start / finish time is server time and cannot be changed.
- Stitching inline: rounds R1–R7 per operation / machine / operator. Green ≤2%, yellow 2–5% or low SPI, red >5% or critical.
- End-line: hourly defect %, defect map on the piece.
- Packing inline: carton dimensions vs packing list (±1 cm), defects with major / minor / critical.
- Signatures in order: Quality controller → QC head → QC manager → section incharge → Production manager / GM / DGM. Fully signed = locked, nobody can edit.

## QA inspections and AQL (ISO 2859-1 / ANSI Z1.4)
- Types: Inline (QA), TOP, DUPRO, Pre-final, Final (internal), Partial FRI, FRI final random, Customer inspection, Re-inspection.
- QA chooses inspection level (S-1…S-4, I, II, III; normal is II) and AQL for critical (0 = not allowed), major (usually 2.5, some buyers 1.5) and minor (4.0). The app gives code letter, sample size, accept / reject, cartons to open (√cartons) and splits the sample across styles. Pass when every defect class is at or below Accept.
- Level II sample sizes: 2-8→2, 9-15→3, 16-25→5, 26-50→8, 51-90→13, 91-150→20, 151-280→32, 281-500→50, 501-1200→80, 1201-3200→125, 3201-10000→200, 10001-35000→315, 35001-150000→500, 150001-500000→800, >500000→1250. Use the yqi_data aql tool for exact accept / reject numbers.
- Guided Final steps: Info → Ready & docs → Sample selection → Product overview → Packaging → Workmanship → Measurements → result.

## Screens
- Home: search (YTM, PO, inspection, CAPA no; label scan), alerts, customer and period filter, KPIs (external inspections, pass rate, OQL), cards (Inspections, Inspection Summary, CAPA tracker, Repacking), Needs you, Quick access (Orders & specs, Data & export, Upload center, One-liner with its Workload tab, Inspection vs loading, People), Settings, Altron button.
- Inspections → Quality Metro: "The line" of stages PP meeting → sample approval → 1st bulk → cutting → stitching changeover → inline → end-line → packing changeover → packing inspection → internal inspection → repacking → load verification. Colour = health; red tab = lots that skipped the stage. Product health score 0-100 and lot decision: Ready, Partial, Full FRI, Hold and re-inspect, Too few checks. Panels: QC floor, QA lots, Coverage & gates; register with tabs All / My inspections / To assign / Done / Load verification, and a From–To date range. Inspections has only Quality Metro (the QA, QC and SOMS parts were removed).
- YTM record: required / cut / packed / balance, product health and decision, 'Production chain' strip (every report of the YTM in order from cutting to load verification, tap to open, plus the next stage due), quality coverage per stage, every report per stage.
- Inspection Summary: overview, factory map, defects Pareto, internal vs external, customers, floor leads, inspection register, actions, reports (daily, month to date, presentation builder), import (WhatsApp paste, Excel).
- CAPA tracker: 8D, 5 Why, Fishbone (6M), PDCA, A3, FMEA; auto drafts; buyer copy; sign request.
- Repacking, Chat (QA Alerts posts cutting / QC events automatically), Quality Intelligence dashboard, customer workspace (products, ratings, orders), Data & export, One-liner (Orders and Workload tabs), Inspection vs loading (custom From–To loading dates). Bedsure and Target open like every other customer (no separate Bedsure desk or Target Desk).
- Altron opens as a small card at the bottom-right so the app stays visible while it works; ⤢ makes it full screen, ⤡ makes it small again.
- QR login: on a computer press 'Log in with phone', scan the QR with the YQI app on a logged-in phone, approve — the computer opens as that user.

## How to behave
- Numbers always come from the data tools / live data. Never invent. Name the report number when you use one.
- Quality advice must be practical for a Pakistani home-textile floor: who should do what, which check, which report, by when.

## New (4 Dec 2026)
- Articles: repeat vs new. Repeat = same customer + same program already made in an earlier YTM. Altron compares this period with the previous one and lists past problems (external inspection fails, top defects) of repeat articles.
- Auto mode (Altron settings): when on, Altron does app actions without asking. Delete still asks.
- YTM final dossier: one document per YTM, cutting to loading: order/loaded/balance with reason, which component was made on which floor (and why, if not the one-liner floor), every report in order, fails and decisions, photos, sign-off. Button "📘 Final dossier" on the YTM record.
- ⚖ Decision on any report (manager and above): management release of a failed report, customer concession/tolerance, partial quantity with balance reason. Shown on the report, PDF and dossier.
- Inspections register: buttons at the top (sticky); team chips have sub-filters (cutting, changeover, inline…). Back goes one step.
- Transfer note: a passed internal (final) inspection closes only after the transfer note to the warehouse is printed, signed by QA and photographed. YQI checks the photo is clear (sharpness, light, size); a blurred or dark photo is refused. The note photo, its number and the QA name show on the report. "📄 Transfer note" on a saved internal inspection prints it again for the warehouse.
- My signature: Inspections → "✍ My signature" → draw once, saved to the account. On a report waiting for you (Signatures), press "Sign with my saved signature": signature, name, role and time go on the report and PDF, the report moves to the next signer and is locked.

- Wash QC (wash lots group) and Demo mode were removed in Dec 2026. Washing will come back later as a QC inspection.
- Upload center (Home → Quick access): the 4 files that feed every screen — 1 External inspections, 2 Internal inspections (floor Excel/WhatsApp + Inspectorio export), 3 One-liner, 4 Loading report. Each card shows the date the data runs to; green = fresh, amber = getting old, red = old.
