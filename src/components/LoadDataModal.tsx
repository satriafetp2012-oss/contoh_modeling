import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { INITIAL_METADATA_CATALOGUE } from '../data/metadata';
import { MODEL_MODULES } from '../data/metadata';
import {
  DistrictBaseline,
  Language,
  ModelModuleId,
  SimulationOutput,
} from '../model/types';
import { downloadCSV } from '../utils/format';

interface LoadDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  districts: DistrictBaseline[];
  lang: Language;
  suppliedModules: Record<ModelModuleId, boolean>;
  onApplyUploadedDistricts: (
    updatedDistricts: DistrictBaseline[],
    modulesUpdated: ModelModuleId[]
  ) => void;
  onApplyPrecomputedOutput: (precomputed: SimulationOutput) => void;
  onResetToSynthetic: () => void;
}

interface ValidationIssue {
  rowNumber: number;
  issueType:
    | 'UNKNOWN_CODE'
    | 'MISSING_PERIOD'
    | 'DUPLICATE_KEY'
    | 'OUT_OF_RANGE'
    | 'UNIT_MISMATCH';
  description: string;
}

interface CompletenessRow {
  indicatorId: string;
  indicatorName: string;
  module: ModelModuleId;
  y2022Pct: number;
  y2023Pct: number;
  y2024Pct: number;
  y2025Pct: number;
  y2026Pct: number;
}

export const LoadDataModal: React.FC<LoadDataModalProps> = ({
  isOpen,
  onClose,
  districts,
  lang,
  suppliedModules,
  onApplyUploadedDistricts,
  onApplyPrecomputedOutput,
  onResetToSynthetic,
}) => {
  const [activeTab, setActiveTab] = useState<'csv' | 'json'>('csv');
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([]);
  const [completenessReport, setCompletenessReport] = useState<CompletenessRow[]>([]);
  const [validRowCount, setValidRowCount] = useState<number>(0);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const districtCodeSet = new Set(districts.map((d) => d.code));
  const indicatorMap = new Map(INITIAL_METADATA_CATALOGUE.map((i) => [i.id, i]));

  const processLongFormatRows = (
    rows: {
      kab_kota_code: string;
      kab_kota_name: string;
      province: string;
      indicator_id: string;
      period: string;
      value: number;
      source: string;
    }[]
  ) => {
    const issues: ValidationIssue[] = [];
    const seenKeys = new Set<string>();
    const countsByIndYear = new Map<string, Set<string>>();
    const modulesTouched = new Set<ModelModuleId>();

    // Map of district overrides for 2025 baseline values
    const districtOverrides = new Map<string, Partial<DistrictBaseline['attributes2025']>>();
    let validCount = 0;

    rows.forEach((r, idx) => {
      const rowNum = idx + 2;
      if (!districtCodeSet.has(r.kab_kota_code)) {
        issues.push({
          rowNumber: rowNum,
          issueType: 'UNKNOWN_CODE',
          description: `Kode kab_kota_code "${r.kab_kota_code}" tidak ditemukan dalam daftar 514 kab/kota BPS/Kemenkes.`,
        });
        return;
      }

      if (!r.period || !/^\d{4}(-\d{2})?$/.test(r.period)) {
        issues.push({
          rowNumber: rowNum,
          issueType: 'MISSING_PERIOD',
          description: `Format period "${r.period}" tidak valid (gunakan YYYY atau YYYY-MM).`,
        });
        return;
      }

      const key = `${r.kab_kota_code}__${r.indicator_id}__${r.period}`;
      if (seenKeys.has(key)) {
        issues.push({
          rowNumber: rowNum,
          issueType: 'DUPLICATE_KEY',
          description: `Duplikasi entri untuk (${r.kab_kota_code}, ${r.indicator_id}, ${r.period}).`,
        });
        return;
      }
      seenKeys.add(key);

      if (!Number.isFinite(r.value) || r.value < 0) {
        issues.push({
          rowNumber: rowNum,
          issueType: 'OUT_OF_RANGE',
          description: `Nilai "${r.value}" di luar rentang valid (< 0 atau bukan angka).`,
        });
        return;
      }

      // Check proportion unit mismatch (if indicator is a proportion 0..1 but uploaded as > 100)
      if (r.indicator_id.startsWith('IND_ILP_') && r.value > 100 && r.indicator_id !== 'IND_ILP_03') {
        issues.push({
          rowNumber: rowNum,
          issueType: 'UNIT_MISMATCH',
          description: `Ketidaksesuaian satuan pada ${r.indicator_id}: nilai ${r.value} melebihi skala proporsi (0–1 atau 0–100%).`,
        });
        return;
      }

      validCount++;
      const yr = r.period.slice(0, 4);
      const indYrKey = `${r.indicator_id}__${yr}`;
      if (!countsByIndYear.has(indYrKey)) {
        countsByIndYear.set(indYrKey, new Set());
      }
      countsByIndYear.get(indYrKey)!.add(r.kab_kota_code);

      const indMeta = indicatorMap.get(r.indicator_id);
      if (indMeta) {
        modulesTouched.add(indMeta.modelModule);
      }

      // Map 2025 indicator values to district baseline attributes
      if (yr === '2025') {
        const normVal = r.value > 1 ? Math.min(0.98, r.value / 100) : Math.min(0.98, r.value);
        const existing = districtOverrides.get(r.kab_kota_code) || {};
        if (r.indicator_id === 'IND_ILP_14') existing.kaderTrainedPct = normVal;
        if (r.indicator_id === 'IND_ILP_02') existing.posyanduSessionsHeld = normVal;
        if (r.indicator_id === 'IND_ILP_05') existing.healthWorkersRatio = normVal;
        if (r.indicator_id === 'IND_ILP_08') existing.stockAvailabilityPct = normVal;
        if (r.indicator_id === 'IND_ILP_18') existing.digitalToolUsePct = normVal;
        districtOverrides.set(r.kab_kota_code, existing);
      }
    });

    // Build completeness report across indicators x years (2022-2026)
    const report: CompletenessRow[] = INITIAL_METADATA_CATALOGUE.slice(0, 12).map((ind) => {
      const getPct = (yr: string) => {
        const c = countsByIndYear.get(`${ind.id}__${yr}`)?.size || 0;
        return Number(((c / districts.length) * 100).toFixed(1));
      };
      return {
        indicatorId: ind.id,
        indicatorName: ind.component,
        module: ind.modelModule,
        y2022Pct: getPct('2022'),
        y2023Pct: getPct('2023'),
        y2024Pct: getPct('2024'),
        y2025Pct: getPct('2025'),
        y2026Pct: getPct('2026'),
      };
    });

    setValidationIssues(issues);
    setCompletenessReport(report);
    setValidRowCount(validCount);

    if (validCount > 0) {
      const updatedDistricts = districts.map((d) => {
        const ov = districtOverrides.get(d.code);
        if (!ov) return d;
        return {
          ...d,
          attributes2025: {
            ...d.attributes2025,
            ...ov,
          },
          source: 'uploaded' as const,
        };
      });
      onApplyUploadedDistricts(updatedDistricts, Array.from(modulesTouched));
      setUploadStatusMsg(
        lang === 'id'
          ? `Berhasil memvalidasi & memetakan ${validCount} baris data ke parameter baseline 2025 (${modulesTouched.size} modul diperbarui).`
          : `Successfully validated & mapped ${validCount} data rows to 2025 baseline inputs (${modulesTouched.size} modules updated).`
      );
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return;

      const parsedRows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        return {
          kab_kota_code: cols[0] || '',
          kab_kota_name: cols[1] || '',
          province: cols[2] || '',
          indicator_id: cols[3] || '',
          period: cols[4] || '',
          value: Number(cols[5]),
          source: cols[6] || 'uploaded',
        };
      });

      processLongFormatRows(parsedRows);
    };
    reader.readAsText(file);
  };

  const handlePrecomputedJSONUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (parsed && parsed.kpis && parsed.timeSeries) {
          onApplyPrecomputedOutput({
            ...parsed,
            source: 'precomputed',
          });
          setUploadStatusMsg(
            lang === 'id'
              ? 'File JSON luaran model terkomputasi berhasil dimuat. Dashboard kini menampilkan hasil model riil secara langsung.'
              : 'Precomputed model output JSON loaded. Dashboard is now displaying real model outputs directly.'
          );
        } else {
          setUploadStatusMsg(
            lang === 'id'
              ? 'Struktur JSON tidak sesuai skema SimulationOutput (wajib memuat kpis, timeSeries, cascadesScenario).'
              : 'JSON structure does not match SimulationOutput schema.'
          );
        }
      } catch {
        setUploadStatusMsg('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleTemplate = () => {
    const sampleRows = districts.slice(0, 10).flatMap((d) => [
      {
        kab_kota_code: d.code,
        kab_kota_name: d.name,
        province: d.provinceName,
        indicator_id: 'IND_ILP_14',
        period: '2025',
        value: Number((d.attributes2025.kaderTrainedPct * 100).toFixed(1)),
        source: 'Microsite_Promkes_2025',
      },
      {
        kab_kota_code: d.code,
        kab_kota_name: d.name,
        province: d.provinceName,
        indicator_id: 'IND_ILP_08',
        period: '2025-06',
        value: Number((d.attributes2025.stockAvailabilityPct * 100).toFixed(1)),
        source: 'ASPAK_2025',
      },
    ]);
    downloadCSV('template_data_ilp_long_format.csv', sampleRows);
  };

  const handleLoadDemoRealDataset = (fullModules: boolean) => {
    const targetInds = fullModules
      ? [
          'IND_ILP_01',
          'IND_ILP_03',
          'IND_ILP_05',
          'IND_ILP_08',
          'IND_ILP_09',
          'IND_ILP_12',
          'IND_ILP_14',
          'IND_OUT_01',
          'IND_OUT_02',
          'IND_OUT_03',
        ]
      : ['IND_ILP_14', 'IND_ILP_08', 'IND_OUT_01'];

    const demoRows = districts.flatMap((d) =>
      targetInds.map((indId) => ({
        kab_kota_code: d.code,
        kab_kota_name: d.name,
        province: d.provinceName,
        indicator_id: indId,
        period: '2025',
        value: Number((Math.min(0.92, d.attributes2025.kaderTrainedPct + 0.12) * 100).toFixed(1)),
        source: 'Routine_Validation_2025',
      }))
    );

    // Also inject 2 intentional validation warnings to demonstrate validation report if partial
    if (!fullModules) {
      demoRows.push({
        kab_kota_code: '9999',
        kab_kota_name: 'Kab. Kode Tidak Dikenal',
        province: 'Nasional',
        indicator_id: 'IND_ILP_14',
        period: '2025',
        value: 55,
        source: 'Test',
      });
      demoRows.push({
        kab_kota_code: districts[0].code,
        kab_kota_name: districts[0].name,
        province: districts[0].provinceName,
        indicator_id: 'IND_ILP_14',
        period: '2025',
        value: 145, // >100% unit mismatch
        source: 'Test',
      });
    }

    processLongFormatRows(demoRows);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'id'
                  ? 'Muat Data Rutin (CSV/Excel) atau Luaran Model Terkomputasi (JSON)'
                  : 'Load Routine Data (CSV/Excel) or Precomputed Model Output (JSON)'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'id'
                  ? 'Validasi kode 514 kab/kota, kelengkapan periode 2022–2026, duplikasi, dan pemetaan otomatis ke parameter baseline 2025.'
                  : 'Validates 514 district codes, 2022–2026 period completeness, duplicates, and maps to 2025 baseline inputs.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Module Real-Data Status Grid */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">
              {lang === 'id'
                ? 'Status Pasokan Data Riil per Modul Model (Spanduk Ilustratif hilang jika seluruh modul terpenuhi):'
                : 'Real Data Supply Status by Model Module:'}
            </span>
            <button
              type="button"
              onClick={() => {
                onResetToSynthetic();
                setValidationIssues([]);
                setCompletenessReport([]);
                setUploadStatusMsg(null);
              }}
              className="text-rose-700 hover:underline font-medium"
            >
              {lang === 'id' ? 'Kembalikan ke Data Sintetis' : 'Reset to Synthetic Data'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {MODEL_MODULES.map((mod) => {
              const isReal = suppliedModules[mod];
              return (
                <div
                  key={mod}
                  className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${
                    isReal
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  <span className="truncate">{mod}</span>
                  <span className="font-mono text-[10px]">
                    {isReal ? 'RIIL' : 'SINTETIS'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('csv')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'csv'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>1. Unggah Data Indikator Long-Format (CSV/Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('json')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'json'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileJson className="w-4 h-4" />
            <span>2. Muat Luaran Model Terkomputasi (Precomputed JSON)</span>
          </button>
        </div>

        {activeTab === 'csv' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="font-bold text-slate-900">
                  Format Kolom Wajib (Long Format):
                </div>
                <code className="block font-mono text-[11px] text-teal-900 bg-teal-50 px-2 py-1 rounded">
                  kab_kota_code, kab_kota_name, province, indicator_id, period, value, source
                </code>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadSampleTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template CSV</span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Pilih File CSV</span>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleCSVUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Quick Verification Demo Buttons for Workshop Reviewers */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Uji cepat validator data:</span>
              <button
                type="button"
                onClick={() => handleLoadDemoRealDataset(false)}
                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg font-medium"
              >
                Simulasikan Unggah Sebagian Modul (+ Contoh Error Validasi)
              </button>
              <button
                type="button"
                onClick={() => handleLoadDemoRealDataset(true)}
                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-lg font-medium"
              >
                Simulasikan Unggah Seluruh 8 Modul Lengkap (Hilangkan Banner Ilustratif)
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-slate-900">
                Adaptor Luaran Model Eksternal (Precomputed JSON):
              </div>
              <p className="text-slate-600">
                Memuat objek kuantil hasil model R/Python (`scenario × district × year × output × draw quantiles`). Ketika dimuat, dashboard menampilkan angka tersebut secara langsung tanpa menjalankan mesin in-browser.
              </p>
            </div>

            <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer shrink-0">
              <FileJson className="w-3.5 h-3.5" />
              <span>Pilih File JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handlePrecomputedJSONUpload}
                className="hidden"
              />
            </label>
          </div>
        )}

        {uploadStatusMsg && (
          <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-2.5 text-xs text-teal-950 font-medium">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{uploadStatusMsg}</span>
          </div>
        )}

        {/* Validation Issues & Data Quality Completeness Report */}
        {(validationIssues.length > 0 || completenessReport.length > 0) && (
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Laporan Kualitas Data (Data Quality Report) — {validRowCount.toLocaleString()} Baris Valid
              </h3>
              {completenessReport.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCSV(
                      'laporan_kualitas_kelengkapan_data_ilp.csv',
                      completenessReport.map((r) => ({ ...r }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Laporan Kualitas Data (CSV)</span>
                </button>
              )}
            </div>

            {validationIssues.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>Ditemukan {validationIssues.length} Catatan Validasi Data:</span>
                </div>
                <ul className="space-y-1 text-xs text-amber-900 font-mono max-h-32 overflow-y-auto">
                  {validationIssues.map((iss, idx) => (
                    <li key={idx}>
                      [Baris {iss.rowNumber} · {iss.issueType}] {iss.description}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {completenessReport.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-60">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-semibold">ID & Indikator</th>
                      <th className="py-2 px-2.5 font-semibold">Modul Model</th>
                      <th className="py-2 px-2 font-semibold text-right">2022 (%)</th>
                      <th className="py-2 px-2 font-semibold text-right">2023 (%)</th>
                      <th className="py-2 px-2 font-semibold text-right">2024 (%)</th>
                      <th className="py-2 px-2 font-semibold text-right">2025 (%)</th>
                      <th className="py-2 px-2 font-semibold text-right">2026 (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {completenessReport.map((r) => (
                      <tr key={r.indicatorId} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-medium text-slate-900">
                          <span className="font-mono text-slate-500 mr-1.5">{r.indicatorId}</span>
                          {r.indicatorName}
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-600">{r.module}</td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums">{r.y2022Pct}%</td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums">{r.y2023Pct}%</td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums">{r.y2024Pct}%</td>
                        <td className="py-1.5 px-2 text-right font-mono font-bold text-teal-800 tabular-nums">
                          {r.y2025Pct}%
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums">{r.y2026Pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
