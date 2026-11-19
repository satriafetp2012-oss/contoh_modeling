import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import {
  DataAvailabilityStatus,
  Language,
  ModelParameter,
  SimulationOutput,
} from '../../model/types';
import { formatNumber } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface AssumptionsTabProps {
  output: SimulationOutput;
  parameters: ModelParameter[];
  lang: Language;
  onUpdateParameter: (id: string, field: 'low' | 'central' | 'high', value: number) => void;
  onResetParameters: () => void;
  onOpenFeedback: (chartTitle: string) => void;
}

export const AssumptionsTab: React.FC<AssumptionsTabProps> = ({
  output,
  parameters,
  lang,
  onUpdateParameter,
  onResetParameters,
  onOpenFeedback,
}) => {
  // Tornado chart data
  const tornadoChartData = output.tornadoItems.map((item) => ({
    name:
      lang === 'id'
        ? item.parameterNameId.length > 42
          ? `${item.parameterNameId.slice(0, 42)}…`
          : item.parameterNameId
        : item.parameterNameEn.length > 42
          ? `${item.parameterNameEn.slice(0, 42)}…`
          : item.parameterNameEn,
    lowDelta: item.lowOutcomeDeathsAverted - item.baseOutcomeDeathsAverted,
    highDelta: item.highOutcomeDeathsAverted - item.baseOutcomeDeathsAverted,
    lowOutcome: item.lowOutcomeDeathsAverted,
    baseOutcome: item.baseOutcomeDeathsAverted,
    highOutcome: item.highOutcomeDeathsAverted,
    swing: item.swing,
  }));

  const formatDataAvailabilityNote = (
    status: DataAvailabilityStatus,
    type: ModelParameter['type']
  ) => {
    if (status === 'Tersedia') {
      return lang === 'id'
        ? 'Data tersedia (Sistem Rutin Kemenkes/BPJS)'
        : 'Data available (Routine System)';
    }
    if (status === 'Tersedia sebagian') {
      return lang === 'id'
        ? `Data tersedia sebagian → dikombinasikan ${type === 'published' ? 'literatur' : 'studi lokus / expert judgment'}`
        : `Partially available → supplemented with ${type}`;
    }
    return lang === 'id'
      ? `Belum ada data rutin → memakai ${type === 'published' ? 'literatur publikasi' : 'expert judgment'}`
      : `Not yet available → uses ${type === 'published' ? 'published literature' : 'expert judgment'}`;
  };

  return (
    <div className="space-y-6">
      {/* 1. One-Way Sensitivity Analysis Tornado Chart */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Analisis Sensitivitas Satu Arah (Tornado Chart): Parameter "${output.tornadoItems[0]?.parameterNameId}" memiliki rentang ayunan dampak terbesar (${formatNumber(output.tornadoItems[0]?.swing || 0, lang)} kematian dicegah).`
            : `One-Way Sensitivity Tornado Chart: "${output.tornadoItems[0]?.parameterNameEn}" produces the largest outcome swing (${formatNumber(output.tornadoItems[0]?.swing || 0, lang)} deaths averted).`
        }
        subtitle={
          lang === 'id'
            ? 'Menunjukkan perubahan estimasi kematian dicegah ketika masing-masing parameter digeser ke batas Rendah (Low) dan batas Tinggi (High) sambil menahan parameter lain pada nilai Tengah (Central).'
            : 'Shows change in total deaths averted when each parameter is varied individually from its Low to High bound while holding all other parameters at their Central value.'
        }
        periodLabel={`2025–${output.config.horizonYear}`}
        sourceNote="Analisis sensitivitas deterministik satu arah di sekitar nilai median baseline skenario aktif."
        csvFilename="tornado_sensitivitas_asumsi_ilp.csv"
        csvData={output.tornadoItems}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={tornadoChartData}
              layout="vertical"
              margin={{ top: 12, right: 28, left: 28, bottom: 12 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(v) => (v > 0 ? `+${v}` : String(v))}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={260}
                tick={{ fontSize: 11, fill: '#1E293B' }}
              />
              <Tooltip
                formatter={(val: unknown, name: unknown) => {
                  const num = Number(val ?? 0);
                  return [
                    `${num > 0 ? '+' : ''}${formatNumber(num, lang)} jiwa (vs Baseline)`,
                    String(name ?? ''),
                  ];
                }}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="lowDelta"
                name={lang === 'id' ? 'Parameter Nilai Rendah (Low)' : 'Low Parameter Bound'}
                fill="#D97706"
                radius={[4, 0, 0, 4]}
              />
              <Bar
                dataKey="highDelta"
                name={lang === 'id' ? 'Parameter Nilai Tinggi (High)' : 'High Parameter Bound'}
                fill="#0F766E"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 2. Editable Parameter Table with Linked Data Availability Status */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? 'Tabel Parameter & Asumsi Model yang Dapat Diedit: Setiap parameter terhubung dengan status ketersediaan data di katalog Data & Metadata.'
            : 'Editable Model Parameter & Assumption Table: Every parameter is linked to its routine data availability status in the Data & Metadata inventory.'
        }
        subtitle={
          lang === 'id'
            ? 'Ubah nilai Rendah / Tengah / Tinggi di bawah ini untuk menguji asumsi kebijakan atau kalibrasi lokal; hasil simulasi dan grafik Tornado langsung diperbarui.'
            : 'Edit Low / Central / High values below to test policy assumptions or local calibrations; model outputs and the Tornado chart update immediately.'
        }
        periodLabel="Parameter Model 2025–2035"
        sourceNote="Nilai parameter bersumber dari data rutin Kemenkes/BPJS, publikasi ilmiah, atau konsensus pakar Workshop UGM–Kemenkes."
        csvFilename="tabel_asumsi_parameter_model_ilp.csv"
        csvData={parameters.map((p) => ({
          id: p.id,
          name: lang === 'id' ? p.nameId : p.nameEn,
          low: p.low,
          central: p.central,
          high: p.high,
          unit: p.unit,
          type: p.type,
          dataStatus: p.dataStatus,
          linkedIndicators: p.linkedIndicatorIds.join('; '),
          source: p.source,
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs text-slate-600">
            {lang === 'id'
              ? `Menampilkan ${parameters.length} parameter kunci (Odds Ratio, waktu layanan, biaya satuan, dan pengali luaran penyakit).`
              : `Showing ${parameters.length} core parameters (Odds Ratios, service minutes, unit costs, and disease outcome multipliers).`}
          </div>
          <button
            type="button"
            onClick={onResetParameters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kembalikan Nilai Default' : 'Reset Default Values'}</span>
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2.5 px-3 font-semibold">Nama Parameter</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Rendah (Low)</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Tengah (Central)</th>
                <th className="py-2.5 px-2.5 font-semibold text-right">Tinggi (High)</th>
                <th className="py-2.5 px-2.5 font-semibold">Satuan</th>
                <th className="py-2.5 px-2.5 font-semibold">Tipe & Status Data</th>
                <th className="py-2.5 px-3 font-semibold">Sumber & Indikator Terkait</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {parameters.map((param) => {
                const stepVal =
                  param.central >= 1000 ? 100_000 : param.central >= 5 ? 0.5 : 0.01;
                return (
                  <tr key={param.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-900 max-w-xs">
                      {lang === 'id' ? param.nameId : param.nameEn}
                    </td>
                    <td className="py-2.5 px-2.5 text-right">
                      <input
                        type="number"
                        step={stepVal}
                        value={param.low}
                        onChange={(e) =>
                          onUpdateParameter(param.id, 'low', Number(e.target.value))
                        }
                        className="w-24 px-2 py-1 text-right font-mono text-xs bg-white border border-slate-300 rounded-md tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 text-right">
                      <input
                        type="number"
                        step={stepVal}
                        value={param.central}
                        onChange={(e) =>
                          onUpdateParameter(param.id, 'central', Number(e.target.value))
                        }
                        className="w-24 px-2 py-1 text-right font-mono font-bold text-teal-900 text-xs bg-teal-50/50 border border-teal-400 rounded-md tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 text-right">
                      <input
                        type="number"
                        step={stepVal}
                        value={param.high}
                        onChange={(e) =>
                          onUpdateParameter(param.id, 'high', Number(e.target.value))
                        }
                        className="w-24 px-2 py-1 text-right font-mono text-xs bg-white border border-slate-300 rounded-md tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 font-mono text-slate-600">{param.unit}</td>
                    <td className="py-2.5 px-2.5">
                      <div className="font-semibold text-slate-800">
                        {param.type === 'data'
                          ? 'Data Rutin'
                          : param.type === 'published'
                            ? 'Publikasi Ilmiah'
                            : 'Expert Judgment'}
                      </div>
                      <div
                        className={`text-[11px] ${
                          param.dataStatus === 'Tersedia'
                            ? 'text-emerald-700'
                            : param.dataStatus === 'Tersedia sebagian'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {formatDataAvailabilityNote(param.dataStatus, param.type)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                      <div>{param.source}</div>
                      {param.linkedIndicatorIds.length > 0 && (
                        <div className="text-[11px] font-mono text-teal-800 mt-0.5">
                          Indikator: {param.linkedIndicatorIds.join(' · ')}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
};
