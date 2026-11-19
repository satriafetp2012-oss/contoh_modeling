import React, { useEffect, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CascadeStageId,
  IndividualDiseaseId,
  Language,
  SimulationOutput,
} from '../../model/types';
import { INDIVIDUAL_DISEASE_COLORS } from '../../model/engine';
import { t } from '../../i18n';
import { formatNumber, formatQuantile, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface HealthImpactTabProps {
  output: SimulationOutput;
  savedScenarios: SimulationOutput[];
  initialDisease?: IndividualDiseaseId;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

const STAGES: CascadeStageId[] = [
  'screened',
  'positiveCheck',
  'referred',
  'referralCompleted',
  'diagnosed',
  'treated',
  'completedControlled',
];

const SCENARIO_COLORS = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#E11D48'];

export const HealthImpactTab: React.FC<HealthImpactTabProps> = ({
  output,
  savedScenarios,
  initialDisease,
  lang,
  onOpenFeedback,
}) => {
  const dict = t(lang);
  const [selectedDisease, setSelectedDisease] = useState<IndividualDiseaseId>(
    initialDisease || 'DM'
  );

  useEffect(() => {
    if (initialDisease) {
      setSelectedDisease(initialDisease);
    }
  }, [initialDisease]);

  const periodStr = `2025–${output.config.horizonYear}`;
  const diseaseObj = output.byIndividualDisease[selectedDisease];

  const allComparedScenarios = [
    output,
    ...savedScenarios.filter((s) => s.config.id !== output.config.id),
  ];

  // 1. Cascade Data for Selected Disease (TB, DM, HT, or KIA)
  const cascadeData = STAGES.map((stage) => {
    const scen = diseaseObj.cascadeScenario[stage];
    const comp = diseaseObj.cascadeComparator[stage];
    return {
      stageKey: stage,
      stageLabel: dict.cascadeStages[stage],
      scenarioMedian: Math.round(scen.median),
      scenarioLow95: Math.round(scen.low95),
      scenarioHigh95: Math.round(scen.high95),
      comparatorMedian: Math.round(comp.median),
      incremental: Math.round(Math.max(0, scen.median - comp.median)),
    };
  });

  // 2. Multi-Scenario Comparison Data for Selected Disease
  const diseaseScenarioComparisonBars = allComparedScenarios.map((s, idx) => {
    const d = s.byIndividualDisease[selectedDisease];
    return {
      scenarioName:
        idx === 0
          ? `${s.config.name} (${lang === 'id' ? 'Aktif' : 'Active'})`
          : s.config.name,
      shortName:
        s.config.name.length > 24 ? `${s.config.name.slice(0, 24)}…` : s.config.name,
      additionalFound: Math.round(d.additionalFound.median),
      additionalTreated: Math.round(d.additionalTreated.median),
      additionalControlled: Math.round(d.additionalControlled.median),
      hospAverted: Math.round(d.hospitalisationsAverted.median),
      deathsAverted: Math.round(d.deathsAverted.median),
      bpjsSavingsBillion: Number((d.bpjsSavingsRupiah.median / 1e9).toFixed(2)),
    };
  });

  // 3. Multi-Scenario Time Series (2025-2035) for Selected Disease
  const diseaseMultiScenarioTimeSeries = diseaseObj.annualSeries.map((pt, yrIdx) => {
    const row: Record<string, string | number | number[]> = {
      year: pt.year,
      activeDeaths: pt.deathsAverted,
      activeBand: [pt.deathsLow95, pt.deathsHigh95],
      activeHosp: pt.hospitalisationsAverted,
      activeControlled: pt.controlled,
    };
    allComparedScenarios.forEach((s, sIdx) => {
      const sPt = s.byIndividualDisease[selectedDisease].annualSeries[yrIdx] || pt;
      row[`scen_deaths_${sIdx}`] = sPt.deathsAverted;
      row[`scen_hosp_${sIdx}`] = sPt.hospitalisationsAverted;
    });
    return row;
  });

  // 4. All 4 Diseases Small Multiples Data (2025-2035)
  const fourDiseaseTimeSeries = output.timeSeries.map((pt) => ({
    year: pt.year,
    tbDeaths: pt.byDisease.TB.deathsAverted,
    tbHosp: pt.byDisease.TB.hospitalisationsAverted,
    dmDeaths: pt.byDisease.DM.deathsAverted,
    dmHosp: pt.byDisease.DM.hospitalisationsAverted,
    htDeaths: pt.byDisease.HT.deathsAverted,
    htHosp: pt.byDisease.HT.hospitalisationsAverted,
    kiaDeaths: pt.byDisease.KIA.deathsAverted,
    kiaHosp: pt.byDisease.KIA.hospitalisationsAverted,
  }));

  const diseaseKpiTiles = [
    {
      label: lang === 'id' ? 'Populasi Sasaran / Berisiko' : 'Target / At-Risk Population',
      primary: `${formatNumber(diseaseObj.targetPopulation, lang)} ${dict.common.unitPeople}`,
      sub: lang === 'id' ? 'Sasaran skrining tahunan' : 'Annual screening target',
    },
    {
      label: dict.kpis.additionalFound,
      primary: formatQuantile(diseaseObj.additionalFound, lang, false, dict.common.unitPeople).primary,
      sub: formatQuantile(diseaseObj.additionalFound, lang).interval,
    },
    {
      label: dict.kpis.additionalTreated,
      primary: formatQuantile(diseaseObj.additionalTreated, lang, false, dict.common.unitPeople).primary,
      sub: formatQuantile(diseaseObj.additionalTreated, lang).interval,
    },
    {
      label:
        selectedDisease === 'TB'
          ? lang === 'id'
            ? 'Tambahan Pasien Sembuh Lengkap'
            : 'Additional Cured / Completed'
          : selectedDisease === 'KIA'
            ? lang === 'id'
              ? 'Episode KIA Tuntas Standar'
              : 'Completed Standard MNCH Care'
            : lang === 'id'
              ? 'Tambahan Pasien Terkontrol Stabil'
              : 'Additional Controlled Patients',
      primary: formatQuantile(diseaseObj.additionalControlled, lang, false, dict.common.unitPeople).primary,
      sub: formatQuantile(diseaseObj.additionalControlled, lang).interval,
    },
    {
      label: dict.kpis.hospAverted,
      primary: formatQuantile(diseaseObj.hospitalisationsAverted, lang, false, dict.common.unitCases).primary,
      sub: formatQuantile(diseaseObj.hospitalisationsAverted, lang).interval,
    },
    {
      label: dict.kpis.deathsAverted,
      primary: formatQuantile(diseaseObj.deathsAverted, lang, false, dict.common.unitLives).primary,
      sub: `${lang === 'id' ? 'Hemat BPJS:' : 'BPJS Savings:'} ${formatRupiah(diseaseObj.bpjsSavingsRupiah.median, lang)}`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4-Disease Dashboard Selector Header (TB | DM | HT | KIA) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-teal-800">
            Dashboard Spesifik Penyakit · Evaluasi {periodStr}
          </div>
          <h2 className="text-base font-bold text-slate-900">
            {lang === 'id'
              ? `Dashboard Outcome Penyakit: ${diseaseObj.nameId}`
              : `Disease Outcome Dashboard: ${diseaseObj.nameEn}`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { id: 'TB', label: '1. Tuberkulosis (TB)' },
              { id: 'DM', label: '2. Diabetes Melitus (DM)' },
              { id: 'HT', label: '3. Hipertensi (HT)' },
              { id: 'KIA', label: '4. Kesehatan Ibu & Anak (KIA)' },
            ] as { id: IndividualDiseaseId; label: string }[]
          ).map((tab) => {
            const active = selectedDisease === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedDisease(tab.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: INDIVIDUAL_DISEASE_COLORS[tab.id] }}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Disease-Specific KPI Cards (6 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {diseaseKpiTiles.map((tile, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-1.5"
          >
            <div className="text-[11px] font-medium text-slate-500">{tile.label}</div>
            <div
              className="text-lg font-bold font-mono tabular-nums tracking-tight"
              style={{ color: idx >= 4 ? diseaseObj.color : '#0F172A' }}
            >
              {tile.primary}
            </div>
            <div className="text-[10px] font-mono text-slate-500 tabular-nums">
              {tile.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Disease-Specific Clinical & Programmatic Indicators (Baseline vs Scenario Progress) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'id'
                ? `Indikator Klinis & Programatik Kunci: ${diseaseObj.nameId}`
                : `Key Clinical & Programmatic Indicators: ${diseaseObj.nameEn}`}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'id'
                ? 'Perubahan indikator antara Baseline 2025 dan Skenario ILP berdasarkan persentase komponen aktif yang dipilih.'
                : 'Indicator shift between 2025 Baseline and Active ILP Scenario driven by configured component percentages.'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{periodStr}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {diseaseObj.specificIndicators.map((ind) => (
            <div
              key={ind.id}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
            >
              <div className="text-xs font-semibold text-slate-800 leading-snug min-h-[2.25rem]">
                {lang === 'id' ? ind.labelId : ind.labelEn}
              </div>
              <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                <span className="text-slate-500">
                  Baseline: <strong>{ind.baselineValue}%</strong>
                </span>
                <span className="font-bold text-sm" style={{ color: diseaseObj.color }}>
                  ILP: {ind.scenarioValue}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, ind.scenarioValue)}%`,
                    backgroundColor: diseaseObj.color,
                  }}
                />
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                Satuan: {ind.unit}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 1. Care Cascade Funnel for Selected Disease (TB, DM, HT, or KIA) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Kaskade Layanan ${diseaseObj.nameId}: Skenario ILP meningkatkan pasien berhasil diobati/terkontrol sebesar +${formatNumber(cascadeData[6].incremental, lang)} orang dibanding pembanding (${periodStr}).`
            : `${diseaseObj.nameEn} Care Cascade: ILP scenario increases patients completing/controlling treatment by +${formatNumber(cascadeData[6].incremental, lang)} people vs comparator (${periodStr}).`
        }
        subtitle={
          lang === 'id'
            ? 'Perbandingan jumlah kumulatif individu di setiap tahap kaskade layanan: Diskrining → Skrining Positif → Dirujuk → Rujukan Selesai → Terdiagnosis → Diobati → Sembuh/Terkontrol.'
            : 'Cumulative individuals reaching each care cascade step: Screened → Positive Check → Referred → Referral Completed → Diagnosed → Treated → Completed/Controlled.'
        }
        periodLabel={`${dict.common.period}: ${periodStr}`}
        sourceNote="Probabilitas transisi tiap tahap disesuaikan dari baseline p0 kab/kota tahun 2025 menggunakan skala Odds Ratio (OR) atribut ILP dan ketersediaan wajib logistik BMHP."
        csvFilename={`kaskade_${selectedDisease.toLowerCase()}_${output.config.horizonYear}.csv`}
        csvData={cascadeData}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cascadeData}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 20, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="stageLabel"
                  width={145}
                  tick={{ fontSize: 11, fill: '#1E293B' }}
                />
                <Tooltip
                  formatter={(value: unknown) => `${formatNumber(Number(value ?? 0), lang)} ${dict.common.unitPeople}`}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="comparatorMedian"
                  name={dict.common.comparator}
                  fill="#94A3B8"
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="scenarioMedian"
                  name={dict.common.scenario}
                  fill={diseaseObj.color}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Tahap Kaskade ({selectedDisease})</th>
                  <th className="py-2 px-2.5 font-semibold text-right">{dict.common.comparator}</th>
                  <th className="py-2 px-2.5 font-semibold text-right">{dict.common.scenario} (95% UI)</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Selisih (+)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {cascadeData.map((row) => (
                  <tr key={row.stageKey} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5 font-medium text-slate-800">{row.stageLabel}</td>
                    <td className="py-2 px-2.5 text-right font-mono text-slate-600 tabular-nums">
                      {formatNumber(row.comparatorMedian, lang)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900">
                        {formatNumber(row.scenarioMedian, lang)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        [{formatNumber(row.scenarioLow95, lang)}–{formatNumber(row.scenarioHigh95, lang)}]
                      </div>
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-semibold text-teal-800 tabular-nums">
                      +{formatNumber(row.incremental, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 2. Multi-Scenario Comparison Charts specifically for Selected Disease (TB, DM, HT, or KIA) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Perbandingan Skenario Khusus ${diseaseObj.nameId}: Membandingkan luaran klinis dan trajektori 2025–2035 lintas ${allComparedScenarios.length} skenario.`
            : `${diseaseObj.nameEn} Multi-Scenario Comparison: Comparing clinical outcomes and 2025–2035 trajectories across ${allComparedScenarios.length} scenarios.`
        }
        subtitle={
          lang === 'id'
            ? 'Kiri: Perbandingan Pasien Terkontrol, Rawat Inap Dicegah, dan Kematian Dicegah antar-skenario. Kanan: Trajektori tahunan kematian dicegah (2025–2035) beserta pita ketidakpastian 95%.'
            : 'Left: Controlled patients, hospitalisations averted, and deaths averted across scenarios. Right: Annual deaths averted trajectory (2025–2035) with 95% uncertainty band.'
        }
        periodLabel="Periode: 2025–2035"
        sourceNote={`Simulasi dinamis tahunan untuk ${diseaseObj.nameId} lintas skenario aktif dan skenario tersimpan.`}
        csvFilename={`perbandingan_skenario_${selectedDisease.toLowerCase()}_2025_2035.csv`}
        csvData={diseaseScenarioComparisonBars}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Bar Chart Comparing Scenarios for this Disease */}
          <div className="lg:col-span-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={diseaseScenarioComparisonBars}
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
                  dataKey="hospAverted"
                  name={`${dict.kpis.hospAverted} (${selectedDisease})`}
                  fill={diseaseObj.color}
                  fillOpacity={0.65}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="deathsAverted"
                  name={`${dict.kpis.deathsAverted} (${selectedDisease})`}
                  fill={diseaseObj.color}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Right: Multi-Scenario Line Trajectory + 95% UI Band for this Disease */}
          <div className="lg:col-span-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={diseaseMultiScenarioTimeSeries}
                margin={{ top: 12, right: 20, left: 10, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    if (Array.isArray(value)) {
                      return [
                        `${formatNumber(Number(value[0]), lang)} – ${formatNumber(Number(value[1]), lang)}`,
                        String(name ?? ''),
                      ];
                    }
                    return [formatNumber(Number(value ?? 0), lang), String(name ?? '')];
                  }}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="activeBand"
                  name="95% UI (Skenario Aktif)"
                  fill={diseaseObj.color}
                  stroke="none"
                  fillOpacity={0.18}
                />
                {allComparedScenarios.map((scen, sIdx) => (
                  <Line
                    key={scen.config.id + sIdx}
                    type="monotone"
                    dataKey={`scen_deaths_${sIdx}`}
                    name={
                      sIdx === 0
                        ? `${scen.config.name} (${lang === 'id' ? 'Aktif' : 'Active'})`
                        : scen.config.name
                    }
                    stroke={
                      sIdx === 0
                        ? diseaseObj.color
                        : SCENARIO_COLORS[(sIdx + 1) % SCENARIO_COLORS.length]
                    }
                    strokeWidth={sIdx === 0 ? 2.8 : 2}
                    strokeDasharray={sIdx === 0 ? undefined : '5 3'}
                    dot={{ r: sIdx === 0 ? 3.5 : 2 }}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </ChartCard>

      {/* 3. Side-by-Side 4-Disease Small Multiples (TB / DM / HT / KIA) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? 'Panel 4 Penyakit Secara Berdampingan (Small Multiples): Trajektori Tahunan TB, Diabetes Melitus (DM), Hipertensi (HT), dan KIA (2025–2035).'
            : 'Four-Disease Side-by-Side Panel (Small Multiples): Annual Trajectories of TB, Diabetes (DM), Hypertension (HT), and MNCH/KIA (2025–2035).'
        }
        subtitle={
          lang === 'id'
            ? 'Batang menunjukkan Rawat Inap Dicegah per tahun; garis tebal menunjukkan Kematian Dicegah per tahun untuk masing-masing dari 4 penyakit.'
            : 'Bars represent annual hospitalisations averted; solid lines represent annual deaths averted for each of the 4 individual diseases.'
        }
        periodLabel="Periode: 2025–2035"
        sourceNote="Luaran spesifik penyakit TB, DM, HT, dan KIA dari mesin simulasi ILP (/src/model/engine.ts)."
        csvFilename="small_multiples_4_penyakit_tb_dm_ht_kia_2025_2035.csv"
        csvData={fourDiseaseTimeSeries}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {(
            [
              {
                id: 'TB' as IndividualDiseaseId,
                title: output.byIndividualDisease.TB.nameId,
                deathsKey: 'tbDeaths',
                hospKey: 'tbHosp',
                color: INDIVIDUAL_DISEASE_COLORS.TB,
              },
              {
                id: 'DM' as IndividualDiseaseId,
                title: output.byIndividualDisease.DM.nameId,
                deathsKey: 'dmDeaths',
                hospKey: 'dmHosp',
                color: INDIVIDUAL_DISEASE_COLORS.DM,
              },
              {
                id: 'HT' as IndividualDiseaseId,
                title: output.byIndividualDisease.HT.nameId,
                deathsKey: 'htDeaths',
                hospKey: 'htHosp',
                color: INDIVIDUAL_DISEASE_COLORS.HT,
              },
              {
                id: 'KIA' as IndividualDiseaseId,
                title: output.byIndividualDisease.KIA.nameId,
                deathsKey: 'kiaDeaths',
                hospKey: 'kiaHosp',
                color: INDIVIDUAL_DISEASE_COLORS.KIA,
              },
            ] as const
          ).map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedDisease(item.id)}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                selectedDisease === item.id
                  ? 'border-teal-600 bg-teal-50/20 shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.title}
                </span>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={fourDiseaseTimeSeries}
                    margin={{ top: 8, right: 6, left: -10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="year" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip
                      formatter={(val: unknown) => formatNumber(Number(val ?? 0), lang)}
                      contentStyle={{ fontSize: '11px', borderRadius: '6px' }}
                    />
                    <Bar
                      dataKey={item.hospKey}
                      name={dict.kpis.hospAverted}
                      fill={item.color}
                      fillOpacity={0.25}
                      radius={[3, 3, 0, 0]}
                    />
                    <Line
                      type="monotone"
                      dataKey={item.deathsKey}
                      name={dict.kpis.deathsAverted}
                      stroke={item.color}
                      strokeWidth={2.3}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
};
