import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ILP_COMPONENTS } from '../../data/parameters';
import { Language, PayerId, SimulationOutput } from '../../model/types';
import { t } from '../../i18n';
import { formatNumber, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface CostBreakevenTabProps {
  output: SimulationOutput;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

const ITEM_COLORS = [
  '#0F766E',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#0D9488',
  '#4F46E5',
  '#0284C7',
  '#475569',
];

export const CostBreakevenTab: React.FC<CostBreakevenTabProps> = ({
  output,
  lang,
  onOpenFeedback,
}) => {
  const dict = t(lang);
  const periodStr = `2025–${output.config.horizonYear} (Harga Konstan 2025)`;
  const breakevenYear = output.kpis.breakevenYear;

  const breakevenSeries = output.timeSeries.map((pt) => ({
    year: pt.year,
    cumCostBillion: Number((pt.cumulativeCostRupiah.median / 1e9).toFixed(2)),
    cumSavingsBillion: Number((pt.cumulativeSavingsRupiah.median / 1e9).toFixed(2)),
    annualCostBillion: Number((pt.incrementalCostRupiah.median / 1e9).toFixed(2)),
    annualSavingsBillion: Number((pt.savingsRupiah.median / 1e9).toFixed(2)),
  }));

  const itemizedChartData = output.budgetItemBreakdown.map((item) => ({
    id: item.id,
    shortName:
      (lang === 'id' ? item.nameId : item.nameEn).length > 34
        ? `${(lang === 'id' ? item.nameId : item.nameEn).slice(0, 34)}…`
        : lang === 'id'
          ? item.nameId
          : item.nameEn,
    fullName: lang === 'id' ? item.nameId : item.nameEn,
    categoryCode: item.categoryCode,
    annualBillion: Number((item.annualCostRupiah / 1e9).toFixed(2)),
    cumulativeBillion: Number((item.cumulativeCostRupiah / 1e9).toFixed(2)),
    sharePct: item.shareOfTotalPct,
    formula: item.unitFormula,
    payer: dict.payers[item.primaryPayer],
  }));

  const payerBreakdownData = ILP_COMPONENTS.filter(
    (c) => output.config.activeComponents[c.id]
  ).map((comp) => {
    const row: Record<string, string | number> = {
      component: `${comp.code}: ${lang === 'id' ? comp.nameId.slice(0, 28) : comp.nameEn.slice(0, 28)}...`,
      code: comp.code,
      Kemenkes: 0,
      Provinsi_KabKota: 0,
      Desa: 0,
      BPJS: 0,
    };
    for (const sub of comp.subComponents) {
      const subCost = output.costBySubComponent[sub.id] || 0;
      for (const p of ['Kemenkes', 'Provinsi_KabKota', 'Desa', 'BPJS'] as PayerId[]) {
        row[p] = Number(row[p]) + Number(((subCost * sub.payerShares[p]) / 1e9).toFixed(2));
      }
    }
    return row;
  });

  const subComponentRows = ILP_COMPONENTS.flatMap((comp) =>
    comp.subComponents.map((sub) => {
      const cost = output.costBySubComponent[sub.id] || 0;
      return {
        subId: sub.id,
        componentCode: comp.code,
        name: lang === 'id' ? sub.nameId : sub.nameEn,
        costRupiah: Math.round(cost),
        costBillion: Number((cost / 1e9).toFixed(2)),
        kemenkesSharePct: Math.round(sub.payerShares.Kemenkes * 100),
        pemdaSharePct: Math.round(sub.payerShares.Provinsi_KabKota * 100),
        desaSharePct: Math.round(sub.payerShares.Desa * 100),
        bpjsSharePct: Math.round(sub.payerShares.BPJS * 100),
      };
    })
  );

  return (
    <div className="space-y-6">
      {/* NEW: Itemized Key Budget Breakdown (Insentif Kader, Dana BOK, Dana Desa, BMHP, CKG, SDM) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Breakdown Anggaran per Item Penting ILP: Total ${formatRupiah(output.kpis.incrementalCostRupiah.median, lang)} (Insentif Kader Rp ${formatNumber(output.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah, lang)}/bln, Pagu BOK ${formatRupiah(output.effectiveBudgetInputs.bokAllocationPerDistrictRupiah, lang)}/kab-kota).`
            : `Key Budget Item Breakdown: Total ${formatRupiah(output.kpis.incrementalCostRupiah.median, lang)} (Kader Incentive IDR ${formatNumber(output.effectiveBudgetInputs.kaderIncentiveMonthlyRupiah, lang)}/mo, BOK ${formatRupiah(output.effectiveBudgetInputs.bokAllocationPerDistrictRupiah, lang)}/district).`
        }
        subtitle={
          lang === 'id'
            ? 'Rincian biaya tahunan dan kumulatif untuk 8 pos anggaran utama: Insentif Kader, Dana BOK Puskesmas, Dana Desa Posyandu, BMHP Skrining e-Katalog, Operasional CKG, Pelatihan/Supervisi, Digitalisasi, dan Rekrutmen Nakes.'
            : 'Annual and cumulative expenditure across the 8 primary budget items: Kader Incentives, Puskesmas BOK, Village Funds, BMHP Supplies, CKG Operations, Training/Supervision, Digital Tools, and Staff Hiring.'
        }
        periodLabel={periodStr}
        sourceNote="Dihitung langsung dari persentase komponen aktif ILP (0–100%) dan parameter satuan biaya yang dapat diatur pada sidebar kiri."
        csvFilename="breakdown_item_anggaran_penting_ilp.csv"
        csvData={output.budgetItemBreakdown.map((b) => ({
          categoryCode: b.categoryCode,
          itemName: lang === 'id' ? b.nameId : b.nameEn,
          formula: b.unitFormula,
          primaryPayer: dict.payers[b.primaryPayer],
          annualCostRupiah: Math.round(b.annualCostRupiah),
          cumulativeCostRupiah: Math.round(b.cumulativeCostRupiah),
          shareOfTotalPct: b.shareOfTotalPct,
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={itemizedChartData}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 24, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={185}
                  tick={{ fontSize: 10, fill: '#1E293B' }}
                />
                <Tooltip
                  formatter={(val: unknown) => [
                    `${formatNumber(Number(val ?? 0), lang, 2)} ${dict.common.unitRupiahBillion}`,
                    lang === 'id' ? 'Biaya Kumulatif' : 'Cumulative Cost',
                  ]}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="cumulativeBillion" radius={[0, 4, 4, 0]}>
                  {itemizedChartData.map((_, idx) => (
                    <Cell
                      key={`item-cell-${idx}`}
                      fill={ITEM_COLORS[idx % ITEM_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-6 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Pos Anggaran Penting</th>
                  <th className="py-2 px-2 font-semibold">Rumus / Asumsi</th>
                  <th className="py-2 px-2 font-semibold text-right">Biaya / Thn</th>
                  <th className="py-2 px-2 font-semibold text-right">Total Kumulatif</th>
                  <th className="py-2 px-2 font-semibold text-right">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {output.budgetItemBreakdown.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5">
                      <div className="font-semibold text-slate-900">
                        {lang === 'id' ? item.nameId : item.nameEn}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Pembayar utama: {dict.payers[item.primaryPayer]}
                      </div>
                    </td>
                    <td className="py-2 px-2 font-mono text-[10px] text-teal-900">
                      {item.unitFormula}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                      {formatRupiah(item.annualCostRupiah, lang)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatRupiah(item.cumulativeCostRupiah, lang)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-semibold text-teal-800 tabular-nums">
                      {item.shareOfTotalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 1. Cumulative Incremental Cost vs Cumulative BPJS Savings (Breakeven Chart) */}
      <ChartCard
        findingTitle={
          breakevenYear !== null
            ? lang === 'id'
              ? `Analisis Titik Impas (Breakeven): Penghematan kumulatif klaim rawat inap BPJS melampaui biaya inkremental ILP pada tahun ${breakevenYear}.`
              : `Breakeven Analysis: Cumulative BPJS inpatient hospitalisation savings overtake cumulative incremental ILP costs in ${breakevenYear}.`
            : lang === 'id'
              ? `Analisis Titik Impas (Breakeven): ${dict.kpis.breakevenNotReached} — Penghematan klaim RS menutup sebagian biaya implementasi.`
              : `Breakeven Analysis: ${dict.kpis.breakevenNotReached} — Inpatient claim savings partially offset implementation costs.`
        }
        subtitle={
          lang === 'id'
            ? 'Penghematan dihitung dari Rawat Inap Dicegah × Tarif Klaim INA-CBGs BPJS per area penyakit (TB, komplikasi katastropik DM & HT, komplikasi maternal/NICU KIA) pada harga 2025.'
            : 'Savings equal Hospitalisations Averted × BPJS INA-CBG inpatient cost per admission across TB, DM & HT catastrophic events, and maternal/neonatal complications (2025 prices).'
        }
        periodLabel={periodStr}
        sourceNote="Harga alat & BMHP mengacu pada e-Katalog 2025; biaya klaim rawat inap mengacu pada sampel klaim INA-CBGs BPJS Kesehatan."
        csvFilename="biaya_kumulatif_vs_penghematan_bpjs_2025_2035.csv"
        csvData={breakevenSeries}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakevenSeries}
              margin={{ top: 16, right: 28, left: 16, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#334155' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: dict.common.unitRupiahBillion,
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 11,
                }}
              />
              <Tooltip
                formatter={(val: unknown) => [
                  `${Number(val ?? 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} ${dict.common.unitRupiahBillion}`,
                  '',
                ]}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {breakevenYear !== null && (
                <ReferenceLine
                  x={breakevenYear}
                  stroke="#0F766E"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  label={{
                    value: `${lang === 'id' ? 'Titik Impas' : 'Breakeven'}: ${breakevenYear}`,
                    fill: '#0F766E',
                    fontSize: 12,
                    fontWeight: 700,
                    position: 'top',
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="cumCostBillion"
                name={
                  lang === 'id'
                    ? 'Biaya Inkremental Kumulatif (Miliar Rp)'
                    : 'Cumulative Incremental Cost (Billion IDR)'
                }
                stroke="#DC2626"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
              />
              <Line
                type="monotone"
                dataKey="cumSavingsBillion"
                name={
                  lang === 'id'
                    ? 'Penghematan Kumulatif Klaim BPJS (Miliar Rp)'
                    : 'Cumulative BPJS Inpatient Savings (Billion IDR)'
                }
                stroke="#0F766E"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 2. Stacked Bars by Payer (Kemenkes, Provinsi/Kab-Kota, Desa, BPJS) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Distribusi Beban Pembiayaan Menurut Pembayar: Kemenkes (${formatRupiah(output.costByPayer.Kemenkes, lang)}), Pemda (${formatRupiah(output.costByPayer.Provinsi_KabKota, lang)}), dan Dana Desa (${formatRupiah(output.costByPayer.Desa, lang)}).`
            : `Cost Distribution by Payer: MoH/Kemenkes (${formatRupiah(output.costByPayer.Kemenkes, lang)}), Local Govts (${formatRupiah(output.costByPayer.Provinsi_KabKota, lang)}), and Village Funds (${formatRupiah(output.costByPayer.Desa, lang)}).`
        }
        subtitle={
          lang === 'id'
            ? 'Pembagian biaya inkremental menurut sumber anggaran: Kemenkes (APBN/BOK), Provinsi/Kab-Kota (APBD), Dana Desa (APBDes untuk insentif kader/posyandu), dan BPJS Kesehatan.'
            : 'Incremental cost split across payers: MoH (Kemenkes/BOK), Province/District APBD, Village Fund (Dana Desa for kader allowances), and BPJS Kesehatan.'
        }
        periodLabel={periodStr}
        sourceNote="Porsi pembayar disusun berdasarkan juknis DAK Non-Fisik BOK 2025, pedoman penggunaan Dana Desa untuk Posyandu, dan skema kapitasi/klaim BPJS."
        csvFilename="biaya_menurut_pembayar_ilp.csv"
        csvData={payerBreakdownData}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={payerBreakdownData}
                margin={{ top: 12, right: 20, left: 12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: unknown) => `${Number(val ?? 0).toLocaleString()} ${dict.common.unitRupiahBillion}`}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Kemenkes" stackId="a" name={dict.payers.Kemenkes} fill="#0F766E" />
                <Bar
                  dataKey="Provinsi_KabKota"
                  stackId="a"
                  name={dict.payers.Provinsi_KabKota}
                  fill="#2563EB"
                />
                <Bar dataKey="Desa" stackId="a" name={dict.payers.Desa} fill="#D97706" />
                <Bar dataKey="BPJS" stackId="a" name={dict.payers.BPJS} fill="#64748B" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            {(['Kemenkes', 'Provinsi_KabKota', 'Desa', 'BPJS'] as PayerId[]).map((payer) => {
              const val = output.costByPayer[payer];
              const total = Math.max(
                1,
                Object.values(output.costByPayer).reduce((a, b) => a + b, 0)
              );
              const pct = ((val / total) * 100).toFixed(1);
              return (
                <div
                  key={payer}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      {dict.payers[payer]}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {pct}% dari total biaya inkremental
                    </div>
                  </div>
                  <div className="text-sm font-bold font-mono text-slate-900 tabular-nums">
                    {formatRupiah(val, lang)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ChartCard>

      {/* 3. Cost Breakdown by 12 Sub-Components */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? 'Rincian Biaya Menurut 12 Sub-Komponen ILP (Harga Konstan 2025): Pembiayaan insentif kader (C1.4), BMHP skrining (C2.3), CKG (C5.1), dan SDM (C6.1) merupakan komponen biaya terbesar.'
            : 'Cost Breakdown Across All 12 ILP Sub-Components (2025 Prices): Kader allowances (C1.4), test supplies (C2.3), CKG (C5.1), and health worker hiring (C6.1) represent the largest cost drivers.'
        }
        periodLabel={periodStr}
        sourceNote="Biaya tetap dan variabel per sub-komponen dikalikan jumlah kab/kota terpilih dan durasi horizon evaluasi pada harga 2025."
        csvFilename="rincian_biaya_12_subkomponen_ilp.csv"
        csvData={subComponentRows}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Komponen</th>
                <th className="py-2.5 px-3 font-semibold">Sub-Komponen ILP (12)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Biaya Total ({periodStr})</th>
                <th className="py-2.5 px-3 font-semibold text-right">Kemenkes</th>
                <th className="py-2.5 px-3 font-semibold text-right">Pemda</th>
                <th className="py-2.5 px-3 font-semibold text-right">Dana Desa</th>
                <th className="py-2.5 px-3 font-semibold text-right">BPJS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {subComponentRows.map((row) => (
                <tr key={row.subId} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono font-bold text-teal-800">
                    {row.componentCode}
                  </td>
                  <td className="py-2 px-3 font-medium text-slate-900">{row.name}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatRupiah(row.costRupiah, lang)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 tabular-nums">
                    {row.kemenkesSharePct}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 tabular-nums">
                    {row.pemdaSharePct}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 tabular-nums">
                    {row.desaSharePct}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 tabular-nums">
                    {row.bpjsSharePct}%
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
