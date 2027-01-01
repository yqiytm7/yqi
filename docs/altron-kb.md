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
- QC on the floor = only Changeover (stitching or packing), filled in the app by QC (28 Dec 2026).
- There is no Wastage screen any more (removed).
- CAPA tracker and Repacking = entered in the app.
- Storage: Firebase (all app data). Files (spec PDF, Excel, workspace photos) in Cloudflare D1. No other database or backup copy (Supabase and MongoDB were removed in Dec 2026).

## QC on the floor (1 Jan 2027)
QC does the floor checks in the YQI phone app: inline stitching, random, packing, stitching and packing changeover, cutting, NCP rejection. On the web, Inspections → QC inspection only shows them: Today, Inspections, Report, Dashboard, Sections. Dashboard pages: Overview, Inline, Random, Packing, Changeover, Cutting and, for management and the owner, Operators. The records of the QC app used before YQI (from 10 Nov 2026) are in the same dashboard. DHU = faulty pieces in 100 checked, limit 5%.
Dashboard → Operators: the mill's own list of operators and production checkers beside the checks of the chosen dates: who was checked and who was not, pieces, DHU or good pieces, last check, search by name or number, Excel. The same people can be picked in the phone app. Assembly changeover and Trial run are done in QA's Create inspection.
Today opens with all lines of the day: numbers against target, a table of the lines (most red first), most found defects, who needs attention, pieces by hour. Press a line to see it alone; "All lines" or Back returns. Lines written in different ways in the old QC app ("Line No. 01", "01", "1"; "Mrt02", "MRT 2") are one line. Back always goes one step back inside QC: window, record, line or list, then out.
Delete a QC report or check: only the YQI owner. Report → Delete takes the whole report of that line and day with its signatures; a record → "Delete this check" takes only that one. A reason is needed. For 90 days it can be brought back or deleted for good: Inspections → Deleted (phone app: Today → Deleted reports). A QC can delete his own record in the phone app for 15 minutes.
Sections (sign-ins for the QC phones, made by the YQI owner): each floor can have Cutting (cutting report and diagram), Stitching (changeover and inline), Checking (random inspection and NCP rejection), Packing (changeover and packing inspection), one or all at once. Management gives a section to a QC with his employee code, for always or only today. On the phone: YQI app → QC section sign-in → the section's user name and password; before every inspection the QC writes his employee code.

## Changeovers (stitching and packing)
Checklist: line clearance, machine checks (machine no, SPI, needle, thread), measurements, functional checks, design & labels / packing material & marking. Saved only after QC Head name + photo. Result Pass / All OK. Start and close time from the server.

## QA inspections and AQL (ISO 2859-1 / ANSI Z1.4)
- Types: Inline (QA), TOP, DUPRO, Pre-final, Final (internal), Partial FRI, FRI final random, Customer inspection, Re-inspection.
- QA chooses inspection level (S-1…S-4, I, II, III; normal is II) and AQL for critical (0 = not allowed), major (usually 2.5, some buyers 1.5) and minor (4.0). The app gives code letter, sample size, accept / reject, cartons to open (√cartons) and splits the sample across styles. Pass when every defect class is at or below Accept.
- Level II sample sizes: 2-8→2, 9-15→3, 16-25→5, 26-50→8, 51-90→13, 91-150→20, 151-280→32, 281-500→50, 501-1200→80, 1201-3200→125, 3201-10000→200, 10001-35000→315, 35001-150000→500, 150001-500000→800, >500000→1250. Use the yqi_data aql tool for exact accept / reject numbers.
- Guided Final steps: Info → Ready & docs → Sample selection → Product overview → Packaging → Workmanship → Measurements → result.

## Floor map (1 Jan 2027)
- On Home: a picture of the mill with the score of every building. The small arrow beside "Open the map" hides or shows the picture. "Open the map" opens the mill in 3D.
- Press a building, then a floor. The right side shows the floor's profile: Overview, Daily, Quality, Workload, People, Inspections. The arrow at its corner hides it. Hold a building and drag to put it on the left or right; drag the ground to turn, wheel to zoom. "Walk inside" goes into the floor.
- Score out of 100 = external pass % (40) + internal pass % (30) + OQL against the 1.5% limit (30). 85 and above Good, 70 to 84 Okay, below 70 Low. Pass % leaves out pending and re-inspections. All numbers come from the Inspection Summary, the One-liner, CAPA, Deputation and the QC checks of the day; nothing is entered in the map.
- Also there: 60 second briefing for the morning meeting, Floor league (floor of the month), Mill report, search of an order (YTM) with its journey, late or failed orders, snow, night and HD buttons.
- Who sees it: the YQI owner, and only the people the owner ticks in Settings > People > Groups > "Floor map on Home" (it comes or goes on their Home at once). Everyone else has Home without the map; if they ask about it, say it is not open for their account and the owner can open it. Never customers.

## Screens
- Home: search (YTM, PO, inspection, CAPA no; label scan), alerts, customer and period filter, KPIs (external inspections, pass rate, OQL), cards (Inspections, Inspection Summary, CAPA tracker, Repacking), Needs you, Quick access (Orders & specs, Data & export, Upload center, One-liner with its Workload tab, Inspection vs loading, People), Settings, Altron button.
- Inspections → Quality Metro: "The line" of stages PP meeting → sample approval → 1st bulk → cutting → stitching changeover → inline → end-line → packing changeover → packing inspection → internal inspection → repacking → load verification. Colour = health; red tab = lots that skipped the stage (the QC stops waiting for the new QC link never count as skipped). Every inspection done in YQI shows in Quality Metro: YQI's own reports and QA's inspections (Final, Partial, Re-final, TPR, PP meeting, Sample evaluation, Trial run, Assembly changeover, Product transition, Failures CAP, barcode and accessories); one QA inspection with several YTMs counts for each YTM. Product health score 0-100 and lot decision: Ready, Partial, Full FRI, Hold and re-inspect, Too few checks. Panels: QC floor, QA lots, Coverage & gates; register with tabs All / My inspections / To assign / Done / Load verification, and a From–To date range. Inspections has only Quality Metro (the QA, QC and SOMS parts were removed).
- Inspection Summary → Other inspections: sample evaluation, PP meeting, 1st bulk output, assembly changeover, TPR, DUPRO, VSI, re-inspection, 3rd party FRI and sample pull of the old software (2026). Filters by date, customer, type and result, search, download. They are kept apart: never in OQL, pass rate or the internal numbers. The reports that name their YTM also count at their stop of Quality Metro and of the Floor map metro. Data & export has them as "Other inspections".
- Scorecard (Home → Quick access → Scorecard, managers and above): every customer of a month on one page, under its Sr Manager from Deputation (or as one list). For each customer: pass of the last 6 months as coloured boxes, external and internal pass on one goal scale, and external and internal pass % and OQL %. Filters: pass under 95%, OQL above 2.5%, every goal met. Press a customer for its own scorecard: pass and OQL on the goal scale for 3, 6 or 12 months, inspections, failed, pieces checked, defects, the defects found most, and the floors. Goals: pass above 98% green, 95 to 98% yellow; OQL up to 1.5% green, up to 2.5% yellow. Only the owner changes the goals. Everything is counted by YQI from the inspections and updates by itself; nothing is typed. Excel and PDF.
- Pre-production alerts (Settings → Deputation → Pre-production alerts; list in Workload → New + One-time → Pre-production): each New / One-time program of the week goes as a card to its QA manager from Deputation, who answers for PP Meeting, Sample Evaluation, Assembly Changeover and 1st Bulk Output. If the QA manager has no YQI account, or none is named, it goes to the first senior above with an account, with a text that the person is not in the app. Reminders end at the person chosen as the top of the reporting line.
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
