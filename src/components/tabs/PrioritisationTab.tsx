import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ILP_COMPONENTS } from '../../data/parameters';
import { ComponentId, Language, SimulationOutput } from '../../model/types';
import { t } from '../../i18n';
import { formatNumber, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface PrioritisationTabProps {
  output: SimulationOutput;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

export const PrioritisationTab: React.FC<PrioritisationTabProps> = ({
  output,
  lang,
  onOpenFeedback,
}) => {
  const dict = t(lang);
  const [sortBy, setSortBy] = useState<'impactPerBillionRupiah' | 'deathsAverted' | 'districtName'>(
    'impactPerBillionRupiah'
  );
  const [filterComp, setFilterComp] = useState<ComponentId | 'ALL'>('ALL');

  const sortedMatrix = useMemo(() => {
    const filtered =
      filterComp === 'ALL'
        ? output.prioritisationMatrix
        : output.prioritisationMatrix.filter((m) => m.componentId === filterComp);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'districtName') return a.districtName.localeCompare(b.districtName);
      return b[sortBy] - a[sortBy];
    });
  }, [output.prioritisationMatrix, sortBy, filterComp]);

  // Stepped Greedy Funding Order data
  const greedyChartData = output.greedyFundingSteps.map((s) => ({
    stepLabel: `${lang === 'id' ? 'Langkah' : 'Step'} ${s.step}: ${s.componentId}`,
    componentId: s.componentId,
    costBillion: Number((s.costRupiah / 1e9).toFixed(2)),
    cumulativeCostBillion: Number((s.cumulativeCostRupiah / 1e9).toFixed(2)),
    cumulativeImpact: Math.round(s.cumulativeImpact),
    budgetRemainingBillion: Number((s.budgetRemainingRupiah / 1e9).toFixed(2)),
  }));

  // Shapley-style marginal component contribution data
  const shapleyData = ILP_COMPONENTS.map((c) => ({
    code: c.code,
    name: lang === 'id' ? c.nameId : c.nameEn,
    contributionPct: output.shapleyContributions[c.id] || 0,
  })).sort((a, b) => b.contributionPct - a.contributionPct);

  return (
    <div className="space-y-6">
      {/* 1. Greedy Funding Order Stepped Chart & Table */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Urutan Pendanaan Greedy (Sesuai Pagu BOK ${formatRupiah(output.config.districtBudgetRupiah, lang)}/kab-kota): Mendanai komponen dengan rasio dampak per Rupiah tertinggi terlebih dahulu.`
            : `Greedy Funding Order (Within District Budget ${formatRupiah(output.config.districtBudgetRupiah, lang)}/district): Sequentially funds components with highest marginal impact per Rupiah.`
        }
        subtitle={
          lang === 'id'
            ? 'Algoritma Greedy menambahkan komponen ILP satu per satu berdasarkan rasio efisiensi (dampak kesehatan inkremental per Miliar Rupiah) hingga anggaran BOK kab/kota terpakai.'
            : 'Greedy algorithm iteratively adds the component with the highest incremental health impact per Rupiah until the district budget constraint is reached.'
        }
        periodLabel={`Pagu Anggaran: ${formatRupiah(output.config.districtBudgetRupiah, lang)} / kab-kota`}
        sourceNote="Urutan pendanaan dihitung dengan algoritma greedy (/src/model/engine.ts: computeGreedyFundingOrder)."
        csvFilename="urutan_pendanaan_greedy_ilp.csv"
        csvData={greedyChartData}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={greedyChartData}
                margin={{ top: 12, right: 20, left: 10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="stepLabel" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="cumulativeCostBillion"
                  name={lang === 'id' ? 'Biaya Kumulatif (Miliar Rp)' : 'Cumulative Cost (B IDR)'}
                  fill="#0F766E"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="stepAfter"
                  dataKey="cumulativeImpact"
                  name={lang === 'id' ? 'Dampak Kesehatan Kumulatif (Skor)' : 'Cumulative Health Impact'}
                  stroke="#D97706"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Urutan</th>
                  <th className="py-2 px-2.5 font-semibold">Komponen</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Biaya Tahap</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Biaya Kumulatif</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Sisa Pagu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {output.greedyFundingSteps.map((step) => (
                  <tr key={step.step} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5 font-mono font-bold text-teal-800">
                      #{step.step}
                    </td>
                    <td className="py-2 px-2.5 font-semibold text-slate-900">
                      {step.componentId}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      {formatRupiah(step.costRupiah, lang)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(step.cumulativeCostRupiah, lang)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-500">
                      {formatRupiah(step.budgetRemainingRupiah, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 2. Shapley-style Average Marginal Component Contribution Bars */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Kontribusi Marjinal Rata-Rata Komponen (Metode Shapley): Komponen C1 (${shapleyData[0].contributionPct}%) dan C2 (${shapleyData[1].contributionPct}%) menyumbang lebih dari separuh dampak total ILP.`
            : `Shapley-Style Component Contributions: Core Posyandu/Pustu C1 (${shapleyData[0].contributionPct}%) and Expanded Kader Screening C2 (${shapleyData[1].contributionPct}%) drive over half of total impact.`
        }
        subtitle={
          lang === 'id'
            ? 'Rata-rata kontribusi marjinal setiap komponen di seluruh kemungkinan urutan implementasi (dekomposisi Shapley sehingga total = 100%).'
            : 'Average marginal contribution of each component across all implementation orderings (Shapley decomposition summing to 100%).'
        }
        periodLabel={`2025–${output.config.horizonYear}`}
        sourceNote="Nilai Shapley dihitung dari rata-rata kontribusi marjinal tiap komponen C1–C6 pada seluruh permutasi urutan aktivasi."
        csvFilename="kontribusi_shapley_komponen_ilp.csv"
        csvData={shapleyData}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={shapleyData}
              layout="vertical"
              margin={{ top: 8, right: 24, left: 24, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                domain={[0, 35]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11 }}
              />
              <YAxis type="category" dataKey="code" width={45} tick={{ fontSize: 12, fontWeight: 700 }} />
              <Tooltip
                formatter={(val: unknown) => [`${Number(val ?? 0)}%`, 'Kontribusi Shapley']}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Bar
                dataKey="contributionPct"
                name={lang === 'id' ? 'Kontribusi terhadap Dampak Total (%)' : 'Share of Total Health Impact (%)'}
                fill="#0F766E"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 3. Sortable Matrix of Impact per Rupiah (Component x District) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? 'Matriks Prioritisasi Dampak per Rupiah (Komponen × Kabupaten/Kota): Memungkinkan pengurutan lokus dan komponen dengan efisiensi biaya tertinggi.'
            : 'Prioritisation Matrix of Impact per Rupiah (Component × District): Ranks district-component pairs by cost-effectiveness.'
        }
        periodLabel={`2025–${output.config.horizonYear}`}
        sourceNote="Rasio dampak per Miliar Rupiah dihitung dari (15 × Kematian Dicegah + 1,2 × Rawat Inap Dicegah) dibagi biaya inkremental komponen di kab/kota tersebut."
        csvFilename="matriks_prioritisasi_komponen_kabkota.csv"
        csvData={sortedMatrix.map((m) => ({
          districtCode: m.districtCode,
          districtName: m.districtName,
          provinceName: m.provinceName,
          componentId: m.componentId,
          incrementalCostRupiah: m.incrementalCostRupiah,
          deathsAverted: m.deathsAverted,
          hospitalisationsAverted: m.hospitalisationsAverted,
          impactPerBillionRupiah: m.impactPerBillionRupiah,
          fundedInGreedyOrder: m.fundedInGreedyOrder,
          greedyStepOrder: m.greedyStepOrder ?? 'Di luar pagu',
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">Filter Komponen:</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['ALL', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilterComp(c)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                    filterComp === c
                      ? 'bg-white text-teal-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'id' ? 'Urutkan:' : 'Sort by:'}
            </span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'impactPerBillionRupiah' | 'deathsAverted' | 'districtName'
                )
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="impactPerBillionRupiah">
                {lang === 'id' ? 'Dampak per Miliar Rp (Tertinggi)' : 'Impact per Billion IDR (Highest)'}
              </option>
              <option value="deathsAverted">
                {lang === 'id' ? 'Kematian Dicegah (Tertinggi)' : 'Deaths Averted (Highest)'}
              </option>
              <option value="districtName">
                {lang === 'id' ? 'Nama Kab/Kota (A–Z)' : 'District Name (A–Z)'}
              </option>
            </select>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Kabupaten / Kota</th>
                <th className="py-2.5 px-2.5 font-semibold">Komponen</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Biaya Tahunan</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Rawat Inap Dicegah</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Kematian Dicegah</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Dampak / Miliar Rp</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status Pendanaan BOK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sortedMatrix.slice(0, 90).map((row, idx) => (
                <tr key={`${row.districtCode}-${row.componentId}-${idx}`} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-medium text-slate-900">{row.districtName}</td>
                  <td className="py-2 px-2.5 font-mono font-bold text-teal-800">
                    {row.componentId}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(row.incrementalCostRupiah, lang)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatNumber(row.hospitalisationsAverted, lang)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatNumber(row.deathsAverted, lang, 1)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono font-bold text-teal-800 tabular-nums">
                    {formatNumber(row.impactPerBillionRupiah, lang, 2)}
                  </td>
                  <td className="py-2 px-3 text-center font-mono">
                    {row.fundedInGreedyOrder ? (
                      <span className="text-emerald-800 font-semibold">
                        ✓ Langkah #{row.greedyStepOrder}
                      </span>
                    ) : (
                      <span className="text-slate-400">Melebihi Pagu BOK</span>
                    )}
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
