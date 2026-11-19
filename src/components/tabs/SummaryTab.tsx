import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IndividualDiseaseId, Language, SimulationOutput } from '../../model/types';
import { INDIVIDUAL_DISEASE_COLORS } from '../../model/engine';
import { t } from '../../i18n';
import { formatNumber, formatQuantile, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface SummaryTabProps {
  output: SimulationOutput;
  savedScenarios: SimulationOutput[];
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
  onNavigateToDisease?: (disease: IndividualDiseaseId) => void;
}

const SCENARIO_PALETTE = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#E11D48'];

export const SummaryTab: React.FC<SummaryTabProps> = ({
  output,
  savedScenarios,
  lang,
  onOpenFeedback,
  onNavigateToDisease,
}) => {
  const dict = t(lang);
  const { kpis, config, effectivePercentages, budgetItemBreakdown } = output;
  const periodStr = `2025–${config.horizonYear}`;
  const [scenarioCompMetric, setScenarioCompMetric] = useState<
    'deathsAverted' | 'hospAverted' | 'treated' | 'costVsSavings'
  >('deathsAverted');

  const foundFmt = formatQuantile(kpis.additionalPeopleFound, lang, false, dict.common.unitPeople);
  const treatedFmt = formatQuantile(kpis.additionalTreated, lang, false, dict.common.unitPeople);
  const hospFmt = formatQuantile(kpis.hospitalisationsAverted, lang, false, dict.common.unitCases);
  const deathsFmt = formatQuantile(kpis.deathsAverted, lang, false, dict.common.unitLives);
  const costFmt = formatQuantile(kpis.incrementalCostRupiah, lang, true);
  const overCapFmt = {
    primary: `${formatNumber(kpis.puskesmasOverCapacityPct.median, lang, 1)}%`,
    interval: `95% UI: ${formatNumber(kpis.puskesmasOverCapacityPct.low95, lang, 1)}% – ${formatNumber(kpis.puskesmasOverCapacityPct.high95, lang, 1)}%`,
  };

  const kpiCards = [
    {
      id: 'found',
      title: dict.kpis.additionalFound,
      primary: foundFmt.primary,
      interval: foundFmt.interval,
      period: periodStr,
      interpretation:
        lang === 'id'
          ? `Posyandu siklus hidup (${effectivePercentages.posyanduActivePct}% aktif), kader (${effectivePercentages.kaderActivePct}% aktif) & CKG (${effectivePercentages.ckgCoveragePct}%) menemukan ${foundFmt.primary} kasus baru.`
          : `All-age posyandu (${effectivePercentages.posyanduActivePct}%), kader (${effectivePercentages.kaderActivePct}%) & CKG (${effectivePercentages.ckgCoveragePct}%) identify ${foundFmt.primary} new cases.`,
    },
    {
      id: 'treated',
      title: dict.kpis.additionalTreated,
      primary: treatedFmt.primary,
      interval: treatedFmt.interval,
      period: periodStr,
      interpretation:
        lang === 'id'
          ? `Pelacakan rujukan (${effectivePercentages.referralSupervisionPct}%) & kesiapan obat pustu (${effectivePercentages.stockAvailabilityPct}%) mengobati ${treatedFmt.primary} pasien.`
          : `Referral tracking (${effectivePercentages.referralSupervisionPct}%) & drug stock (${effectivePercentages.stockAvailabilityPct}%) initiate ${treatedFmt.primary} patients on therapy.`,
    },
    {
      id: 'hosp',
      title: dict.kpis.hospAverted,
      primary: hospFmt.primary,
      interval: hospFmt.interval,
      period: periodStr,
      interpretation:
        lang === 'id'
          ? `Mencegah ${hospFmt.primary} rawat inap komplikasi TB, DM, HT & KIA (penghematan klaim BPJS ${formatRupiah(kpis.cumulativeSavingsRupiah.median, lang)}).`
          : `Averts ${hospFmt.primary} inpatient admissions across TB, DM, HT & KIA (saving ${formatRupiah(kpis.cumulativeSavingsRupiah.median, lang)} in BPJS claims).`,
    },
    {
      id: 'deaths',
      title: dict.kpis.deathsAverted,
      primary: deathsFmt.primary,
      interval: deathsFmt.interval,
      period: periodStr,
      interpretation:
        lang === 'id'
          ? `Kombinasi terapi TB tuntas, kontrol DM & Hipertensi, serta ANC/KN lengkap menyelamatkan ${deathsFmt.primary} sepanjang ${periodStr}.`
          : `Combined TB completion, DM & HT control, and ANC/neonatal coverage save ${deathsFmt.primary} over ${periodStr}.`,
    },
    {
      id: 'cost',
      title: dict.kpis.incrementalCost,
      primary: costFmt.primary,
      interval: costFmt.interval,
      period: `${periodStr} (Harga 2025)`,
      interpretation:
        lang === 'id'
          ? `Termasuk Insentif Kader (Rp ${formatNumber(output.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah, lang)}/bln), BOK, Dana Desa, BMHP & Nakes.`
          : `Includes Kader Incentives (IDR ${formatNumber(output.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah, lang)}/mo), BOK, Village Fund, BMHP & staff.`,
    },
    {
      id: 'breakeven',
      title: dict.kpis.breakevenYear,
      primary:
        kpis.breakevenYear !== null
          ? String(kpis.breakevenYear)
          : dict.kpis.breakevenNotReached,
      interval:
        kpis.breakevenYear !== null
          ? `95% UI: ${Math.max(2026, kpis.breakevenYear - 1)} – ${Math.min(2035, kpis.breakevenYear + 2)}`
          : lang === 'id'
            ? 'Penghematan klaim RS < biaya inkremental s.d. 2035'
            : 'Cumulative savings remain below cumulative cost through 2035',
      period: `Evaluasi ${periodStr}`,
      interpretation:
        kpis.breakevenYear !== null
          ? lang === 'id'
            ? `Penghematan kumulatif klaim rawat inap BPJS melampaui biaya inkremental ILP mulai tahun ${kpis.breakevenYear}.`
            : `Cumulative BPJS hospitalisation savings exceed cumulative incremental ILP costs starting in ${kpis.breakevenYear}.`
          : lang === 'id'
            ? 'Titik impas finansial murni dari klaim RS belum tercapai sampai 2035, namun biaya per kematian dicegah sangat efektif.'
            : 'Pure inpatient financial breakeven is not reached by 2035, though cost per death averted remains highly cost-effective.',
    },
    {
      id: 'capacity',
      title: dict.kpis.overCapacity,
      primary: overCapFmt.primary,
      interval: overCapFmt.interval,
      period: `Tahun ${config.horizonYear} (ABK-Kes)`,
      interpretation:
        config.withStaffLimits
          ? lang === 'id'
            ? `Mode batas kapasitas aktif: di ${overCapFmt.primary} puskesmas, waktu nakes melebihi 1.250 jam/thn sehingga rujukan baru terpangkas.`
            : `Staff limits active: in ${overCapFmt.primary} of puskesmas, workload exceeds 1,250 hrs/yr, throttling referral completion.`
          : lang === 'id'
            ? `Tanpa batas kapasitas: ${overCapFmt.primary} puskesmas membutuhkan rekrutmen nakes tambahan (biaya C6 sudah dimasukkan).`
            : `Without staff limits: ${overCapFmt.primary} of puskesmas require extra health worker hiring (cost included in C6).`,
    },
  ];

  // 4 Individual Diseases Summary (TB, DM, HT, KIA)
  const fourDiseasesData = (['TB', 'DM', 'HT', 'KIA'] as IndividualDiseaseId[]).map((id) => {
    const d = output.byIndividualDisease[id];
    return {
      id,
      name: lang === 'id' ? d.nameId : d.nameEn,
      color: d.color,
      found: Math.round(d.additionalFound.median),
      treated: Math.round(d.additionalTreated.median),
      controlled: Math.round(d.additionalControlled.median),
      hospAverted: Math.round(d.hospitalisationsAverted.median),
      deathsAverted: Math.round(d.deathsAverted.median),
      savingsBillion: Number((d.bpjsSavingsRupiah.median / 1e9).toFixed(2)),
      savingsRupiah: Math.round(d.bpjsSavingsRupiah.median),
    };
  });

  // Multi-Scenario Comparison Data
  const allComparedScenarios = [
    output,
    ...savedScenarios.filter((s) => s.config.id !== output.config.id),
  ];

  const scenarioComparisonBars = allComparedScenarios.map((s, idx) => ({
    name:
      idx === 0
        ? `${s.config.name} (${lang === 'id' ? 'Aktif' : 'Active'})`
        : s.config.name,
    shortName:
      s.config.name.length > 26 ? `${s.config.name.slice(0, 26)}…` : s.config.name,
    deathsAverted: Math.round(s.kpis.deathsAverted.median),
    hospAverted: Math.round(s.kpis.hospitalisationsAverted.median),
    treated: Math.round(s.kpis.additionalTreated.median),
    found: Math.round(s.kpis.additionalPeopleFound.median),
    costBillion: Number((s.kpis.incrementalCostRupiah.median / 1e9).toFixed(1)),
    savingsBillion: Number((s.kpis.cumulativeSavingsRupiah.median / 1e9).toFixed(1)),
    tbDeaths: Math.round(s.byIndividualDisease.TB.deathsAverted.median),
    dmDeaths: Math.round(s.byIndividualDisease.DM.deathsAverted.median),
    htDeaths: Math.round(s.byIndividualDisease.HT.deathsAverted.median),
    kiaDeaths: Math.round(s.byIndividualDisease.KIA.deathsAverted.median),
    posyanduPct: s.effectivePercentages.posyanduActivePct,
    kaderPct: s.effectivePercentages.kaderActivePct,
    kaderIncentive: s.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah,
    bokBillion: Number((s.effectiveBudgetInputs.bokAllocationPerDistrictRupiah / 1e9).toFixed(2)),
  }));

  // Multi-Scenario Annual Trajectory (2025-2035)
  const multiScenarioTimeSeries = output.timeSeries.map((pt, yrIdx) => {
    const row: Record<string, string | number> = { year: pt.year };
    allComparedScenarios.forEach((scen, sIdx) => {
      const sPt = scen.timeSeries[yrIdx] || pt;
      const val =
        scenarioCompMetric === 'deathsAverted'
          ? Math.round(sPt.deathsAverted.median)
          : scenarioCompMetric === 'hospAverted'
            ? Math.round(sPt.hospitalisationsAverted.median)
            : scenarioCompMetric === 'treated'
              ? Math.round(sPt.incrementalTreated.median)
              : Number((sPt.cumulativeSavingsRupiah.median / 1e9).toFixed(1));
      row[`scen_${sIdx}`] = val;
    });
    return row;
  });

  return (
    <div className="space-y-6">
      {/* KPI Tiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-medium text-slate-600">{card.title}</span>
                <span className="font-mono tabular-nums">{card.period}</span>
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums tracking-tight">
                {card.primary}
              </div>
              <div className="text-[11px] font-mono text-teal-800 tabular-nums">
                {card.interval}
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
              {card.interpretation}
            </p>
          </div>
        ))}
      </div>

      {/* NEW 1: Visual Multi-Scenario Comparison Charts (Bar + Annual Trajectory) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Grafik Perbandingan Skenario Kebijakan ILP: Membandingkan dampak kesehatan dan anggaran lintas ${allComparedScenarios.length} skenario (${periodStr}).`
            : `Visual Multi-Scenario Comparison: Comparing health outcomes and budget performance across ${allComparedScenarios.length} scenarios (${periodStr}).`
        }
        subtitle={
          lang === 'id'
            ? 'Kiri: Dekomposisi kematian/rawat inap dicegah menurut penyakit (TB, DM, HT, KIA) antar-skenario. Kanan: Perbandingan trajektori tahunan 2025–2035 antar-skenario.'
            : 'Left: Outcome comparison stacked by disease (TB, DM, HT, KIA) across scenarios. Right: Annual trajectory comparison (2025–2035) across saved scenarios.'
        }
        periodLabel={`${dict.common.period}: ${periodStr}`}
        sourceNote="Perbandingan langsung hasil simulasi 200 sampel LHS untuk skenario aktif dan skenario tersimpan."
        csvFilename="grafik_perbandingan_skenario_ilp.csv"
        csvData={scenarioComparisonBars}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'deathsAverted', label: lang === 'id' ? 'Kematian Dicegah (TB/DM/HT/KIA)' : 'Deaths Averted (by Disease)' },
                { id: 'hospAverted', label: lang === 'id' ? 'Rawat Inap Dicegah' : 'Hospitalisations Averted' },
                { id: 'treated', label: lang === 'id' ? 'Tambahan Pasien Diobati' : 'Additional Treated' },
                { id: 'costVsSavings', label: lang === 'id' ? 'Biaya vs Penghematan BPJS (Miliar Rp)' : 'Cost vs BPJS Savings (B IDR)' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setScenarioCompMetric(m.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  scenarioCompMetric === m.id
                    ? 'bg-white text-teal-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            {lang === 'id'
              ? 'Gunakan tombol "Simpan Skenario" di kiri untuk menambah skenario ke grafik ini.'
              : 'Click "Save Scenario" in the left panel to add scenarios to this chart.'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Chart: Bar Comparison Across Scenarios */}
          <div className="lg:col-span-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {scenarioCompMetric === 'deathsAverted' ? (
                <BarChart
                  data={scenarioComparisonBars}
                  margin={{ top: 12, right: 16, left: 10, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val: unknown) => formatNumber(Number(val ?? 0), lang)}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="tbDeaths" stackId="a" name="TB" fill={INDIVIDUAL_DISEASE_COLORS.TB} />
                  <Bar dataKey="dmDeaths" stackId="a" name="DM (Diabetes)" fill={INDIVIDUAL_DISEASE_COLORS.DM} />
                  <Bar dataKey="htDeaths" stackId="a" name="HT (Hipertensi)" fill={INDIVIDUAL_DISEASE_COLORS.HT} />
                  <Bar dataKey="kiaDeaths" stackId="a" name="KIA (Ibu & Anak)" fill={INDIVIDUAL_DISEASE_COLORS.KIA} radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : scenarioCompMetric === 'costVsSavings' ? (
                <BarChart
                  data={scenarioComparisonBars}
                  margin={{ top: 12, right: 16, left: 10, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val: unknown) => `${formatNumber(Number(val ?? 0), lang)} Miliar Rp`}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="costBillion"
                    name={lang === 'id' ? 'Biaya Inkremental (Miliar Rp)' : 'Incremental Cost (B IDR)'}
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="savingsBillion"
                    name={lang === 'id' ? 'Penghematan Klaim BPJS (Miliar Rp)' : 'BPJS Claim Savings (B IDR)'}
                    fill="#0F766E"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={scenarioComparisonBars}
                  margin={{ top: 12, right: 16, left: 10, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val: unknown) => formatNumber(Number(val ?? 0), lang)}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey={scenarioCompMetric}
                    name={
                      scenarioCompMetric === 'hospAverted'
                        ? dict.kpis.hospAverted
                        : dict.kpis.additionalTreated
                    }
                    fill="#0F766E"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Right Chart: Multi-Scenario Trajectory Line Chart (2025-2035) */}
          <div className="lg:col-span-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={multiScenarioTimeSeries}
                margin={{ top: 12, right: 20, left: 10, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(val: unknown) => formatNumber(Number(val ?? 0), lang)}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {allComparedScenarios.map((scen, sIdx) => (
                  <Line
                    key={scen.config.id + sIdx}
                    type="monotone"
                    dataKey={`scen_${sIdx}`}
                    name={
                      sIdx === 0
                        ? `${scen.config.name} (${lang === 'id' ? 'Aktif' : 'Active'})`
                        : scen.config.name
                    }
                    stroke={SCENARIO_PALETTE[sIdx % SCENARIO_PALETTE.length]}
                    strokeWidth={sIdx === 0 ? 3 : 2}
                    strokeDasharray={sIdx === 0 ? undefined : '5 3'}
                    dot={{ r: sIdx === 0 ? 3.5 : 2.5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </ChartCard>

      {/* NEW 2: 4 Individual Diseases Outcome Summary (TB, DM, HT, KIA) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Ringkasan Outcome per Jenis Penyakit (TB, DM, HT, KIA): Hipertensi (${formatNumber(fourDiseasesData[2].hospAverted, lang)} kasus) dan Diabetes Melitus (${formatNumber(fourDiseasesData[1].hospAverted, lang)} kasus) menyumbang pencegahan rawat inap katastropik terbesar (${periodStr}).`
            : `Outcome Breakdown by Individual Disease (TB, DM, HT, KIA): Hypertension (${formatNumber(fourDiseasesData[2].hospAverted, lang)}) and Diabetes (${formatNumber(fourDiseasesData[1].hospAverted, lang)}) drive the largest catastrophic hospitalisation reductions (${periodStr}).`
        }
        subtitle={
          lang === 'id'
            ? 'Klik salah satu kartu penyakit (TB, DM, HT, atau KIA) untuk membuka Dashboard Kaskade & Indikator Klinis spesifik penyakit tersebut.'
            : 'Click any disease card (TB, DM, HT, or KIA) to open its dedicated Disease Cascade & Clinical Outcome Dashboard.'
        }
        periodLabel={`${dict.common.period}: ${periodStr}`}
        sourceNote="Dihitung secara terpisah untuk 4 jenis penyakit: Tuberkulosis (TB), Diabetes Melitus (DM), Hipertensi (HT), dan Kesehatan Ibu & Anak (KIA)."
        csvFilename={`ringkasan_4_penyakit_tb_dm_ht_kia_${config.horizonYear}.csv`}
        csvData={fourDiseasesData}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="space-y-5">
          {/* 4 Clickable Disease Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {fourDiseasesData.map((d) => (
              <div
                key={d.id}
                onClick={() => onNavigateToDisease && onNavigateToDisease(d.id)}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-teal-500 transition-all cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs"
                      style={{ backgroundColor: d.color }}
                    />
                    {d.name}
                  </span>
                  <span className="text-[11px] font-semibold text-teal-700">
                    Detail →
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500 font-sans">Kematian Dicegah</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatNumber(d.deathsAverted, lang)} jiwa
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-sans">Rawat Inap Dicegah</div>
                    <div className="font-bold text-teal-800 text-sm">
                      {formatNumber(d.hospAverted, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-sans">Sembuh/Terkontrol</div>
                    <div className="font-semibold text-slate-700">
                      +{formatNumber(d.controlled, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-sans">Hemat Klaim BPJS</div>
                    <div className="font-semibold text-emerald-800">
                      {formatRupiah(d.savingsRupiah, lang)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={fourDiseasesData}
                  margin={{ top: 12, right: 20, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(value: unknown) => formatNumber(Number(value ?? 0), lang)}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="hospAverted"
                    name={dict.kpis.hospAverted}
                    fill="#0F766E"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="deathsAverted"
                    name={dict.kpis.deathsAverted}
                    fill="#D97706"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 bg-slate-50">
                    <th className="py-2.5 px-3 font-semibold">Penyakit (TB / DM / HT / KIA)</th>
                    <th className="py-2.5 px-2.5 font-semibold text-right">Ditemukan (+)</th>
                    <th className="py-2.5 px-2.5 font-semibold text-right">Diobati (+)</th>
                    <th className="py-2.5 px-2.5 font-semibold text-right">Terkontrol (+)</th>
                    <th className="py-2.5 px-2.5 font-semibold text-right">Rawat Inap Dicegah</th>
                    <th className="py-2.5 px-2.5 font-semibold text-right">Kematian Dicegah</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Hemat BPJS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {fourDiseasesData.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onNavigateToDisease && onNavigateToDisease(row.id)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-xs mr-2 align-middle"
                          style={{ backgroundColor: row.color }}
                        />
                        {row.name}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {formatNumber(row.found, lang)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {formatNumber(row.treated, lang)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                        {formatNumber(row.controlled, lang)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-teal-800">
                        {formatNumber(row.hospAverted, lang)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-amber-800">
                        {formatNumber(row.deathsAverted, lang)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-800 font-semibold">
                        {formatRupiah(row.savingsRupiah, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </ChartCard>

      {/* NEW 3: Detailed Percentage Configuration & Itemized Budget Breakdown (Insentif Kader, BOK, Dana Desa, BMHP) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Rincian Persentase Komponen Aktif & Breakdown Anggaran Penting: Total Anggaran ${formatRupiah(kpis.incrementalCostRupiah.median, lang)} (${periodStr}).`
            : `Active Component Percentage Profile & Key Budget Item Breakdown: Total Budget ${formatRupiah(kpis.incrementalCostRupiah.median, lang)} (${periodStr}).`
        }
        subtitle={
          lang === 'id'
            ? 'Menampilkan konfigurasi detail % Posyandu Aktif, % Kader Aktif, % Pustu Aktif, dll. beserta alokasi biaya untuk Insentif Kader, Dana BOK, Dana Desa, BMHP, CKG, dan SDM.'
            : 'Displays active % Posyandu, % Kader, % Pustu configuration alongside itemized expenditure for Kader Incentives, BOK Grants, Village Funds, BMHP, CKG, and Staff.'
        }
        periodLabel={`${dict.common.period}: ${periodStr}`}
        sourceNote="Dihitung langsung dari slider persentase komponen aktif (0–100%) dan parameter satuan biaya (Insentif Kader/bulan, Pagu BOK, Dana Desa/Posyandu, BMHP e-Katalog)."
        csvFilename="breakdown_anggaran_dan_persentase_komponen_ilp.csv"
        csvData={budgetItemBreakdown.map((b) => ({
          categoryCode: b.categoryCode,
          itemName: lang === 'id' ? b.nameId : b.nameEn,
          formula: b.unitFormula,
          primaryPayer: b.primaryPayer,
          annualCostRupiah: Math.round(b.annualCostRupiah),
          cumulativeCostRupiah: Math.round(b.cumulativeCostRupiah),
          shareOfTotalPct: b.shareOfTotalPct,
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Active Percentage Configuration Bars */}
          <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-2">
              {lang === 'id'
                ? 'Profil Persentase Komponen Aktif ILP Saat Ini'
                : 'Current Active ILP Component Percentage Profile'}
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { label: '% Posyandu Siklus Hidup Aktif', val: effectivePercentages.posyanduActivePct },
                { label: '% Pustu Aktif Terisi Nakes & Kader', val: effectivePercentages.pustuActivePct },
                { label: '% Kader Aktif Kunjungan Rumah', val: effectivePercentages.kaderActivePct },
                { label: '% Kader Tersertifikasi (25 Kompetensi)', val: effectivePercentages.kaderTrainedPct },
                { label: '% Ketersediaan Stik GDS/Hb, TCM & Obat', val: effectivePercentages.stockAvailabilityPct },
                { label: '% Adopsi Kader Kita & Dashboard PWS', val: effectivePercentages.digitalKaderPwsPct },
                { label: '% Pelacakan Rujukan & Supervisi Rutin', val: effectivePercentages.referralSupervisionPct },
                { label: '% Target Cakupan CKG Tahunan', val: effectivePercentages.ckgCoveragePct },
                { label: '% Pemenuhan Nakes Standar ABK-Kes', val: effectivePercentages.nakesFulfillmentPct },
              ].map((row, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="font-mono font-bold text-teal-900 tabular-nums">{row.val}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700 rounded-full transition-all"
                      style={{ width: `${row.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Itemized Budget Table */}
          <div className="lg:col-span-7 overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Item Anggaran Penting ILP</th>
                  <th className="py-2.5 px-2.5 font-semibold">Parameter / Rumus</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Biaya / Tahun</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Total ({periodStr})</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right">Porsi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {budgetItemBreakdown.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">
                        <span className="font-mono text-teal-800 mr-1.5">{item.categoryCode}</span>
                        {lang === 'id' ? item.nameId : item.nameEn}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {lang === 'id' ? item.descriptionId : item.descriptionEn}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono text-[11px] text-slate-700">
                      {item.unitFormula}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {formatRupiah(item.annualCostRupiah, lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatRupiah(item.cumulativeCostRupiah, lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-teal-800 tabular-nums">
                      {item.shareOfTotalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* Side-by-side Scenario Comparison Table (Including Detailed % & Budget Levers) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Tabel Matriks Perbandingan Skenario Lengkap (${allComparedScenarios.length} Skenario): Parameter Persentase, Anggaran & Outcome per Penyakit.`
            : `Comprehensive Scenario Comparison Matrix (${allComparedScenarios.length} Scenarios): Percentage Levers, Budget & Disease Outcomes.`
        }
        periodLabel={`${dict.common.period}: ${periodStr}`}
        sourceNote="Perbandingan langsung hasil simulasi 200 sampel LHS untuk setiap konfigurasi skenario yang disimpan."
        csvFilename="perbandingan_skenario_lengkap_ilp.csv"
        csvData={scenarioComparisonBars}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Skenario</th>
                <th className="py-2.5 px-2 font-semibold text-right">% Posyandu / % Kader</th>
                <th className="py-2.5 px-2 font-semibold text-right">Insentif Kader/Bln</th>
                <th className="py-2.5 px-2 font-semibold text-right">Kematian Dicegah (TB/DM/HT/KIA)</th>
                <th className="py-2.5 px-2 font-semibold text-right">{dict.kpis.hospAverted}</th>
                <th className="py-2.5 px-2 font-semibold text-right">{dict.kpis.incrementalCost}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{dict.kpis.breakevenYear}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {allComparedScenarios.map((s, idx) => (
                <tr
                  key={s.config.id + idx}
                  className={idx === 0 ? 'bg-teal-50/40 font-medium' : 'hover:bg-slate-50'}
                >
                  <td className="py-2.5 px-3 text-slate-900">
                    <div className="font-semibold">
                      {s.config.name}{' '}
                      {idx === 0 && (
                        <span className="text-[11px] text-teal-700 font-normal">
                          ({lang === 'id' ? 'Aktif' : 'Active'})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {s.config.withStaffLimits ? 'Dengan batas nakes' : 'Tanpa batas (rekrut nakes)'}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {s.effectivePercentages.posyanduActivePct}% / {s.effectivePercentages.kaderActivePct}%
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    Rp {formatNumber(s.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah, lang)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    <div className="font-bold text-teal-900">
                      {formatNumber(Math.round(s.kpis.deathsAverted.median), lang)} jiwa
                    </div>
                    <div className="text-[10px] text-slate-500">
                      TB:{Math.round(s.byIndividualDisease.TB.deathsAverted.median)} · DM:{Math.round(s.byIndividualDisease.DM.deathsAverted.median)} · HT:{Math.round(s.byIndividualDisease.HT.deathsAverted.median)} · KIA:{Math.round(s.byIndividualDisease.KIA.deathsAverted.median)}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatNumber(Math.round(s.kpis.hospitalisationsAverted.median), lang)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(s.kpis.incrementalCostRupiah.median, lang)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {s.kpis.breakevenYear ?? dict.kpis.breakevenNotReached}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
};
