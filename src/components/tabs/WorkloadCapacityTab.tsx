import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CadreId, Language, SimulationOutput } from '../../model/types';
import { t } from '../../i18n';
import { formatCompactNumber, formatNumber } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface WorkloadCapacityTabProps {
  output: SimulationOutput;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

export const WorkloadCapacityTab: React.FC<WorkloadCapacityTabProps> = ({
  output,
  lang,
  onOpenFeedback,
}) => {
  const dict = t(lang);
  const [selectedCadre, setSelectedCadre] = useState<CadreId>('perawat');

  const cadreObj =
    output.cadreWorkloads.find((c) => c.cadre === selectedCadre) ||
    output.cadreWorkloads[0];

  // Build waterfall steps for the selected cadre
  const b0 = cadreObj.baselineHours;
  const b1 = b0 - cadreObj.savedByIntegrationHours;
  const b2 = b1 + cadreObj.addedByNewVisitsHours;
  const b3 = b2 + cadreObj.addedByNewChecksHours;
  const b4 = b3 + cadreObj.addedByFollowUpHours;

  const waterfallData = [
    {
      step: lang === 'id' ? '1. Beban Kerja Baseline' : '1. Baseline Staff Time',
      base: 0,
      delta: b0,
      displayVal: b0,
      color: '#64748B',
    },
    {
      step: lang === 'id' ? '2. Dihemat Kunjungan Terintegrasi' : '2. Saved by Integrated Visits',
      base: b1,
      delta: cadreObj.savedByIntegrationHours,
      displayVal: -cadreObj.savedByIntegrationHours,
      color: '#0D9488',
    },
    {
      step: lang === 'id' ? '3. + Kunjungan Baru Siklus Hidup' : '3. + Added by New Visits',
      base: b1,
      delta: cadreObj.addedByNewVisitsHours,
      displayVal: cadreObj.addedByNewVisitsHours,
      color: '#2563EB',
    },
    {
      step: lang === 'id' ? '4. + Pemeriksaan Skrining Baru' : '4. + Added by New Checks',
      base: b2,
      delta: cadreObj.addedByNewChecksHours,
      displayVal: cadreObj.addedByNewChecksHours,
      color: '#D97706',
    },
    {
      step: lang === 'id' ? '5. + Layanan Lanjutan Pasien' : '5. + Follow-up Clinical Care',
      base: b3,
      delta: cadreObj.addedByFollowUpHours,
      displayVal: cadreObj.addedByFollowUpHours,
      color: '#7C3AED',
    },
    {
      step: lang === 'id' ? '6. Total Jam Dibutuhkan' : '6. Total Hours Needed',
      base: 0,
      delta: b4,
      displayVal: b4,
      color: b4 > cadreObj.availableHours ? '#DC2626' : '#0F172A',
    },
  ];

  // Histogram buckets of district capacity utilization (%)
  const histogramData = useMemo(() => {
    const buckets = [
      { range: '< 70%', min: 0, max: 70, count: 0, over: false },
      { range: '70–85%', min: 70, max: 85, count: 0, over: false },
      { range: '85–100%', min: 85, max: 100, count: 0, over: false },
      { range: '100–115% (Over)', min: 100, max: 115, count: 0, over: true },
      { range: '> 115% (Kritis)', min: 115, max: 999, count: 0, over: true },
    ];
    for (const d of output.districtCapacities) {
      for (const b of buckets) {
        if (d.utilizationPct >= b.min && d.utilizationPct < b.max) {
          b.count++;
          break;
        }
      }
    }
    return buckets;
  }, [output.districtCapacities]);

  const rankedOverCapacityDistricts = useMemo(() => {
    return [...output.districtCapacities]
      .sort((a, b) => b.utilizationPct - a.utilizationPct)
      .slice(0, 25);
  }, [output.districtCapacities]);

  return (
    <div className="space-y-6">
      {/* 1. Waterfall Chart by Cadre */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Analisis Waterfall Beban Kerja (${dict.cadres[selectedCadre]}): Utilisasi mencapai ${cadreObj.utilizationPct}% terhadap kapasitas standar ABK-Kes (1.250 jam/nakes/tahun).`
            : `Workload Waterfall (${dict.cadres[selectedCadre]}): Total required hours reach ${cadreObj.utilizationPct}% of available ABK-Kes capacity (1,250 hrs/worker/yr).`
        }
        subtitle={
          lang === 'id'
            ? 'Memisahkan penghematan waktu dari integrasi kunjungan ("satu kunjungan, beberapa kondisi") terhadap tambahan waktu dari perluasan cakupan, cek baru, dan tindak lanjut pasien kronis.'
            : 'Decomposes time saved by visit integration against additional hours required for expanded visit coverage, new ILP checks, and chronic patient follow-up.'
        }
        periodLabel={`Tahun Evaluasi: ${output.config.horizonYear}`}
        sourceNote="Standar kapasitas waktu kerja tersedia mengacu pada Permenkes ABK-Kes = 1.250 jam efektif per nakes per tahun (75.000 menit)."
        csvFilename={`waterfall_beban_kerja_${selectedCadre}_${output.config.horizonYear}.csv`}
        csvData={output.cadreWorkloads.map((c) => ({
          cadre: dict.cadres[c.cadre],
          baselineHours: c.baselineHours,
          savedByIntegrationHours: c.savedByIntegrationHours,
          addedByNewVisitsHours: c.addedByNewVisitsHours,
          addedByNewChecksHours: c.addedByNewChecksHours,
          addedByFollowUpHours: c.addedByFollowUpHours,
          totalNeededHours: c.totalNeededHours,
          availableHours: c.availableHours,
          utilizationPct: c.utilizationPct,
          extraStaffHired: c.extraStaffHired,
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(['kader', 'bidan', 'perawat', 'dokter', 'analis_lab'] as CadreId[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCadre(c)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  selectedCadre === c
                    ? 'bg-white text-teal-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dict.cadres[c]}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono text-slate-700 tabular-nums">
            {lang === 'id' ? 'Kapasitas Tersedia:' : 'Available Capacity:'}{' '}
            <strong>{formatCompactNumber(cadreObj.availableHours, lang)} jam</strong> ·{' '}
            {!output.config.withStaffLimits && cadreObj.extraStaffHired > 0 && (
              <span className="text-teal-800 font-semibold">
                +{formatNumber(cadreObj.extraStaffHired, lang)} nakes baru direkrut
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={waterfallData}
                margin={{ top: 16, right: 20, left: 16, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="step"
                  tick={{ fontSize: 10, fill: '#334155' }}
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(val: unknown, name: unknown) => {
                    if (name === 'base') return ['', ''];
                    return [`${formatNumber(Number(val ?? 0), lang)} ${dict.common.unitHours}`, 'Jam Kerja'];
                  }}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <ReferenceLine
                  y={cadreObj.availableHours}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  label={{
                    value: lang === 'id' ? 'Kapasitas ABK-Kes Tersedia' : 'Available ABK-Kes Capacity',
                    fill: '#DC2626',
                    fontSize: 11,
                    position: 'top',
                  }}
                />
                <Bar dataKey="base" stackId="a" fill="transparent" />
                <Bar dataKey="delta" stackId="a" radius={[4, 4, 0, 0]}>
                  {waterfallData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Jenis Tenaga</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Jam Dibutuhkan</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Jam Tersedia</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Utilisasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {output.cadreWorkloads.map((row) => (
                  <tr
                    key={row.cadre}
                    onClick={() => setSelectedCadre(row.cadre)}
                    className={`cursor-pointer ${
                      row.cadre === selectedCadre ? 'bg-teal-50/60 font-semibold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-2.5 text-slate-900">{dict.cadres[row.cadre]}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      {formatCompactNumber(row.totalNeededHours, lang)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-600">
                      {formatCompactNumber(row.availableHours, lang)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right font-mono tabular-nums font-bold ${
                        row.utilizationPct > 100 ? 'text-rose-700' : 'text-teal-800'
                      }`}
                    >
                      {row.utilizationPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 2. Histogram & Ranked List of Puskesmas/Districts Over Capacity */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Distribusi Beban Kapasitas Puskesmas: ${formatNumber(output.kpis.puskesmasOverCapacityPct.median, lang, 1)}% wilayah mengalami beban waktu kerja nakes melebihi batas 1.250 jam/tahun.`
            : `Puskesmas Capacity Distribution: ${formatNumber(output.kpis.puskesmasOverCapacityPct.median, lang, 1)}% of districts have facility staff hours exceeding the 1,250 hrs/yr threshold.`
        }
        subtitle={
          output.config.withStaffLimits
            ? lang === 'id'
              ? 'Mode Batas Kapasitas AKTIF: Pada puskesmas >100% kapasitas, pasien yang sudah terdiagnosis dilayani lebih dulu dan penyelesaian rujukan baru dipangkas proporsional.'
              : 'Staff Limits ENABLED: Where workload >100%, existing diagnosed patients are served first and new referral completion is scaled down proportionally.'
            : lang === 'id'
              ? 'Mode Tanpa Batas Kapasitas (Kasus Investasi): Defisit jam kerja dipenuhi melalui rekrutmen tenaga kesehatan baru (C6) tanpa pemangkasan rujukan.'
              : 'Without Staff Limits (Investment Case): Any hour deficit is met by hiring additional health workers (C6) without throttling referrals.'
        }
        periodLabel={`Tahun Evaluasi: ${output.config.horizonYear}`}
        sourceNote="Perbandingan jam kerja klinis + UKM per puskesmas terhadap jumlah nakes eksisting × 1.250 jam/tahun (SISDMK / ABK-Kes)."
        csvFilename={`kapasitas_puskesmas_kabkota_${output.config.horizonYear}.csv`}
        csvData={output.districtCapacities.map((d) => ({
          districtCode: d.districtCode,
          districtName: d.districtName,
          provinceName: d.provinceName,
          puskesmasCount: d.puskesmasCount,
          requiredHoursPerPuskesmas: d.requiredHoursPerPuskesmas,
          availableHoursPerPuskesmas: d.availableHoursPerPuskesmas,
          utilizationPct: d.utilizationPct,
          isOverCapacity: d.isOverCapacity,
          referralReductionFactor: Number(d.referralReductionFactor.toFixed(3)),
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Histogram */}
          <div className="lg:col-span-5 space-y-2">
            <h4 className="text-xs font-semibold text-slate-700">
              {lang === 'id'
                ? 'Histogram Utilisasi Kapasitas Nakes Kab/Kota'
                : 'Histogram of District Staff Capacity Utilization'}
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={histogramData}
                  margin={{ top: 10, right: 16, left: 4, bottom: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: unknown) => [`${Number(val ?? 0)} Kab/Kota`, 'Jumlah']}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {histogramData.map((entry, idx) => (
                      <Cell
                        key={`hist-${idx}`}
                        fill={entry.over ? '#DC2626' : '#0F766E'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Ranked List */}
          <div className="lg:col-span-7 space-y-2">
            <h4 className="text-xs font-semibold text-slate-700">
              {lang === 'id'
                ? 'Peringkat 25 Kab/Kota dengan Rasio Beban Kerja Puskesmas Tertinggi'
                : 'Top 25 Districts Ranked by Puskesmas Workload-to-Capacity Ratio'}
            </h4>
            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Kabupaten / Kota</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Jam/Pkm Dibutuhkan</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Jam/Pkm Tersedia</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Utilisasi</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Faktor Rujukan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rankedOverCapacityDistricts.map((d) => (
                    <tr key={d.districtCode} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {d.districtName}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatNumber(d.requiredHoursPerPuskesmas, lang)} jam
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-600">
                        {formatNumber(d.availableHoursPerPuskesmas, lang)} jam
                      </td>
                      <td
                        className={`py-2 px-2.5 text-right font-mono tabular-nums font-bold ${
                          d.isOverCapacity ? 'text-rose-700' : 'text-teal-800'
                        }`}
                      >
                        {d.utilizationPct}%
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {(d.referralReductionFactor * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </ChartCard>
    </div>
  );
};
