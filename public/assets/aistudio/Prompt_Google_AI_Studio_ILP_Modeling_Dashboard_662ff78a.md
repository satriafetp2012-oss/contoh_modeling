# Prompt for Google AI Studio (Build mode): ILP Health System Modeling Dashboard

Source: *PPT WORKSHOP METADATA_171126_final.pptx* (Workshop Metadata, Jakarta, 18–19 Nov 2026), with structural details from *ILP_Modeling_Framework_4Nov2026_UGM-review.docx*.

How to use: paste **Prompt 1** into AI Studio → Build. Once the first version runs, send Prompts 2–5 one at a time. AI Studio works better when you build in stages than when you send one very large prompt.

---

## PROMPT 1: Core app

```
Build a web app called "ILP Health System Model: Scenario Explorer" (Indonesian: "Model Sistem Kesehatan ILP – Penjelajah Skenario").

PURPOSE
This is the modeling interface for a health system model of Integrasi Layanan Primer (ILP), Indonesia's reform of primary health care. Ministry of Health (Kemenkes) planners use it to answer two policy questions:
1. Investment case: Is ILP, as designed, worth funding nationwide? Compare ILP at low, moderate and high fidelity against (a) ILP as currently implemented and (b) the previous vertical programme approach.
2. Prioritisation: Which ILP components should be funded, in which districts (kabupaten/kota), and in what order?
Users are policy makers and programme officers, not modelers. Make it clear and simple, and always show uncertainty.

TECH
- React + TypeScript + Tailwind + Recharts. Client-side only. No backend, no login.
- Put all model logic in /src/model (pure TypeScript functions) and keep it separate from the UI.
- Put all input data in /src/data as typed JSON/TS files, so that the real model output and the real data can replace the synthetic data later.
- UI language: Bahasa Indonesia by default, with an ID/EN toggle. Keep all strings in one i18n file.
- Show a persistent banner: "Angka-angka ini hanya contoh / Illustrative values only" until real data is loaded.

MODEL STRUCTURE (encode exactly this)
Health areas (3): TB; Hipertensi & Diabetes (HT/DM); KIA (maternal, newborn and child health).
Life stages (5): Ibu hamil & nifas; Anak usia dini (0–6); Usia sekolah & remaja (7–17); Dewasa (18–59); Lansia (60+).
Service platforms (5): Kunjungan rumah kader; Posyandu; Pustu; Puskesmas; CKG (Cek Kesehatan Gratis).
ILP components (6) and their sub-components (12):
  C1 Posyandu semua umur, kunjungan rumah kader & pustu (core of ILP): launch ILP in the district; organise puskesmas into clusters; open posyandu and pustu to every life stage; fund ILP in the district, including kader allowances.
  C2 Skrining kader diperluas: train kader (purwa/madya/utama certification); add TB, blood pressure and blood glucose checks to kader visits; supply test strips and drugs.
  C3 Alat digital kader & dashboard: Kader Kita app; LAM/PWS dashboard.
  C4 Supervisi & peningkatan mutu: supervision of kader and puskesmas–kader meetings.
  C5 CKG: running the free annual health check.
  C6 Tambahan tenaga kesehatan: hiring health workers of each type.
Health system attributes (changed by sub-components): active kader per household, % kader trained, posyandu sessions held, pustu staffed, test/drug stock availability, digital tool use, referral tracking, supervision frequency, health workers by type.
Care cascade per health area: screened → positive check → referred → referral completed → diagnosed → treated → completed/controlled → (hospitalisations averted, deaths averted).
Scope: 514 districts, aggregated to 38 provinces and national; annual results 2025 (baseline) to 2035.

SIMPLIFIED COMPUTATION ENGINE (/src/model)
- Coverage: for each life stage × platform, people seen = population × share seen at least once/year × visits per person.
- Checks: a check matrix (life stage × platform × check type). Each check has a flag "addedByILP" and a field "feedsModel" (TB | HTDM | KIA | none). Checks that feed no model (e.g. vision, teeth, mental health) count only toward time and supplies.
- A visit is counted ONCE however many checks are made. Kader time per visit = fixed minutes + minutes per check.
- Step probabilities: start from each district's 2025 baseline p0. For a "required" attribute (e.g. a TB test needs working testing equipment), multiply by availability. For each other attribute, adjust on the odds scale: odds = p0/(1−p0) × Π OR_k^(Δattribute_k). Convert back to a probability so it stays between 0 and 1. Each OR has a low/central/high range.
- Fidelity: low/moderate/high = median of the bottom/middle/top third of districts for each attribute. A district already above the target keeps its own value.
- Staff capacity: staff time needed = caseload × minutes per task, compared with 1,250 available hours per health worker per year (ABK-Kes), minus time already in use. Two modes:
  (a) Without staff limits (investment case): hire the extra staff needed and add their cost.
  (b) With staff limits (prioritisation): when time needed > free time, people already diagnosed are served first and referral completion is reduced proportionally.
- Disease outputs: use simple placeholder functions (clearly marked TODO) that map cascade outputs to hospitalisations and deaths averted per health area. The real TB model, HT/DM model and LiST will replace them later.
- Cost: supplies and equipment (e-Katalog prices), staff, and the fixed costs of each sub-component. Report in rupiah at 2025 prices, by payer: Kemenkes, Provinsi/Kab-Kota, Desa, BPJS.
- Savings = hospitalisations averted × BPJS cost per hospitalisation. Breakeven year = first year in which cumulative savings ≥ cumulative incremental cost.
- Prioritisation: incremental health impact per rupiah for each component per district. Funding order = greedy: add the component with the highest impact per rupiah until the district budget (default = 2025 BOK) is spent. Component contribution = average marginal contribution across all orderings (Shapley-style).
- Uncertainty: run 200 draws (Latin hypercube over the parameter ranges) and report the median and 95% interval.

LAYOUT
Left sidebar: "Pengaturan Skenario"
- Use case: Kasus Investasi | Prioritisasi (this sets the staff-limits mode by default, but allow an override)
- Geography: Nasional → Provinsi → Kab/Kota (searchable)
- Comparator: Program vertikal | ILP saat ini
- Scenario: Fidelitas rendah / sedang / tinggi; or custom, with a toggle for each of the 6 components
- Horizon: 2025–2035 slider
- Budget (prioritisation mode only): default BOK 2025, editable
- "Jalankan" button. Save up to 4 scenarios for side-by-side comparison.

Main tabs:
1. Ringkasan: KPI tiles (additional people found, treated, hospitalisations averted, deaths averted, incremental cost, breakeven year, % puskesmas over capacity). Each tile shows an uncertainty range and a short plain-language interpretation.
2. Dampak Kesehatan: cascade funnel for each health area (scenario vs comparator), time series to 2035 with uncertainty bands, and side-by-side small multiples for TB / HT-DM / KIA.
3. Kunjungan & Pemeriksaan: heatmap of life stage × platform (people seen, visits); a check matrix table with "+" on checks added by ILP and colour by the disease model each check feeds; and an illustration titled "Satu kunjungan, beberapa kondisi" comparing integrated vs separate cascade counting.
4. Waktu Kerja & Kapasitas: waterfall chart (baseline staff time → time saved by integrated visits → time added by new visits, new checks and follow-up care → total), by cadre (kader, bidan, perawat, dokter, analis lab); ranked list and histogram of puskesmas whose time needed exceeds time available.
5. Biaya & Titik Impas: line chart of cumulative incremental cost vs cumulative savings with the breakeven year marked; stacked bars by payer; cost breakdown by sub-component.
6. Prioritisasi: matrix of impact per rupiah (component × district) with sorting; table and stepped chart of the funding order; component contribution bars.
7. Peta: district-level choropleth for any output. Let the user upload a GeoJSON of Indonesian kab/kota boundaries. If none is uploaded, fall back to a sortable table grouped by province.
8. Asumsi: editable parameter table (name, low/central/high, source, type: data | published | expert judgment) and a tornado chart for one-way sensitivity analysis.

Every chart has: a one-sentence title that states the finding, a "Sumber/asumsi" tooltip, and CSV/PNG download.

SYNTHETIC DATA
Generate plausible synthetic data for all 514 districts across 38 provinces (the real province names are fine; district names can be "Kab/Kota 001…" with a province code), with district-to-district variation. Mark every synthetic value with source = "synthetic". Do not present any synthetic number as real.

DESIGN
Clean and calm, suitable for government. Use a neutral background, one primary colour, and a consistent colour for each health area (TB, HT/DM, KIA) on every chart. Use accessible contrast and a responsive layout down to tablet size.
```

---

## PROMPT 2: Data & Metadata tab (from the workshop data mapping)

```
Add a tab "Data & Metadata" that serves as the model's data inventory, built from the Workshop Metadata (Jakarta, 18–19 Nov 2026).

1) Indicator catalogue (editable table, stored in /src/data/metadata.ts). Columns: Group (Indikator ILP | Indikator Outcome Program), Component, Indicator/variable, Operational definition, Numerator, Denominator, Source dataset, Programme unit/PIC, Frequency (bulanan/tahunan), Lowest level (nasional/provinsi/kab-kota/faskes), Period available, Status (Tersedia | Tersedia sebagian | Tidak tersedia), Gap notes, Proxy/alternative source, Follow-up action, Model module that uses it (Kunjungan & pemeriksaan | Layanan lanjutan | Model TB | Model HT-DM | LiST/KIA | Waktu kerja | Biaya | Validasi).

Pre-fill these components and their variables:
ILP indicators: Kesiapan puskesmas ILP (SK, SOP, cluster-based rooms, ILP start date per kab/kota); Kesiapan pustu & posyandu (active pustu and posyandu, those serving every life stage, kader home visits); Pembiayaan ILP (BOK per kab/kota, posyandu/pustu operational budget); Cakupan layanan pustu & posyandu (visits, people served by life stage, services provided); Ketersediaan nakes (by profession and facility before/after ILP, recruitment, employment status, distribution); Beban kerja & kapasitas (visits per worker, minutes per service, available hours, worker:population ratio); Pembiayaan nakes (salary/incentive, recruitment, training); Logistik TB/PTM/KIA (BMHP, screening and diagnostic tools, procurement, stock-outs, costs); Digitalisasi PWS (puskesmas using the PWS dashboard, update frequency, report completeness and timeliness); Biaya digitalisasi PWS; Pelaksanaan supervisi (activities, frequency, kader supervised, supervisor:kader ratio); Mutu dari supervisi (competency assessment, adherence to screening and referral standards); Sumber daya supervisi; Ketersediaan kader (total, active, trained, purwa/madya/utama); Kapasitas kader (people served, TB symptom screens, glucose and BP checks, referrals); Beban kerja kader; Pembiayaan kader (incentives from local government, payment mechanism); Digitalisasi Kader Kita (registered and active kader, recorded visits/screens, completeness); Biaya Kader Kita.
Programme outcome indicators: TB (symptom screens, presumptive TB, tested, positive, treated, hospitalised, deaths); DM and HT (checks, positive, referred, diagnosed, treated, adherent, controlled, hospitalised, deaths); Kesehatan Ibu (pregnant women, ANC first visit and ANC 6x, high-risk pregnancies, place of delivery, abortion, hospitalisation, deaths); Bayi & anak (live births, stillbirths, neonatal visits, immunisation status, hospitalisation, deaths); Imunisasi (0–11 months complete/incomplete/zero-dose, baduta booster at 12–23 months); CKG coverage (facilities, targets, participants, checks by type, coverage by age and area); CKG follow-up (positive, referred, completed referral, diagnosed and treated); CKG resources and cost.

Source datasets for dropdowns: Sarpras & Alkes (ASPAK), SDMK, Obat & Vaksin, Microsite kader, Realisasi BOK, Indikator KIA, Imunisasi, PTM (DM & HT), CKG, Tuberkulosis (SITB), Komdat Kesprimkom, ILP, Kader Kita (PATH), BPJS claims, e-Katalog.

2) Expected data coverage panel: period 2022–2026 (before vs after ILP), 514 kab/kota, monthly aggregation preferred, units of analysis nasional/provinsi/kab-kota/faskes/siklus hidup, structured Excel format. Note that all of these can be adjusted to what data are available.

3) Availability views: a stacked bar of status by component; a heatmap of indicator × year (2022–2026) showing availability; and a filter by workshop group (Kelompok 1: Pusdatin/BKPK/HSI/ILP; Kelompok 2: Sarpras-Alkes/SDMK/Farmasi/BOK; Kelompok 3: CKG/PTM/TB; Kelompok 4: KIA/Imunisasi/Promkes/microsite).

4) Validation checklist for each indicator, using the DM example: Definition (e.g. the threshold and measurement period for "controlled"), Numerator, Denominator (examined vs treated vs registered), Period (has the definition changed during 2022–2026?), Aggregation (monthly/annual; district/facility), Duplication (unique patients or visits; patients who move between facilities), Access (PIC, format, request procedure).
Show these distinctions as reminder chips: "Tidak dikumpulkan ≠ dikumpulkan tetapi tidak tersimpan di unit ini", "Tidak tersedia bulanan ≠ tidak tersedia sama sekali", "Perubahan definisi/sistem pencatatan harus didokumentasikan".

5) Link each indicator to the model modules and parameters that use it. In the Asumsi tab, show a badge on each parameter: "data tersedia / sebagian / belum ada → memakai literatur atau expert judgment".

6) Import/export: export the catalogue to Excel/CSV, and import an updated catalogue after the workshop.
```

---

## PROMPT 3: Data upload and model-output adapter

```
Add a "Muat Data" (Load Data) dialog:
- Upload CSV/XLSX files in long format: kab_kota_code, kab_kota_name, province, indicator_id, period (YYYY or YYYY-MM), value, source.
- Validate on upload: unknown codes, missing periods, duplicates, values out of range, unit mismatch. Show a data quality report (completeness % by indicator × year) and let the user download it.
- Map uploaded indicators to model baseline inputs (2025 values) and calibration targets (2022–2026 trends).
- Also accept a JSON file of precomputed outputs from the real model (scenario × district × year × output × draw quantiles). When one is loaded, the dashboard displays it directly instead of running the in-browser engine.
- When real data are loaded, the "illustrative" banner disappears only for the modules that are fully supplied with real data.
```

---

## PROMPT 4: Workshop Q&A feedback panel

```
Add a "Masukan" (Feedback) side panel that reviewers can open from any tab, with the four workshop question groups as structured forms:
1. Apakah kita mengajukan pertanyaan yang tepat? (ILP decisions in the next 1–2 years; which outputs matter most for planning and budgeting)
2. Apa yang belum ada? (missing components, checks or health areas; missing costs or payers such as kader incentives or dana desa)
3. Apakah hubungan antarkomponen sudah akurat? (which attributes most limit referral and treatment; what happens when staff time runs out: delayed services, fewer checks, or tasks shifted to kader)
4. Data apa yang dapat menguji model? (which routine systems hold the data, who can grant access, availability of ILP cost data)
Each entry records the tab/chart it refers to, the reviewer's unit and a timestamp. Store entries in memory and allow export to CSV.
```

---

## PROMPT 5: Polish and checks

```
Review the app and fix the following:
- Every number shows units, the period and an uncertainty interval where one applies.
- The visit-counted-once rule holds: integrated visits are never counted more than once in caseload or time.
- Results with staff limits are never better than results without staff limits.
- The breakeven year shows "belum tercapai sampai 2035" if cumulative savings never reach cumulative cost.
- Add a "Tentang model" page: the purpose (2 use cases), the 4-step logic (sub-components → attributes → step probabilities → disease models → outcomes and cost), and what the model leaves out (conditions other than TB/HT/DM/KIA, hospital quality of care, demand-side factors).
- Add unit tests for /src/model (odds adjustment stays within 0–1, breakeven logic, greedy funding order, capacity cap).
```
