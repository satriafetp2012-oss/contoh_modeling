import React, { useMemo, useState } from 'react';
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
import { CheckSquare, Download, FileUp, Plus, Search } from 'lucide-react';
import {
  IndicatorGroupType,
  MetadataIndicator,
  MODEL_MODULES,
  SOURCE_DATASETS,
  VALIDATION_REMINDER_STATEMENTS,
  WORKSHOP_GROUPS,
  WorkshopGroupType,
} from '../../data/metadata';
import { DataAvailabilityStatus, Language, ModelModuleId } from '../../model/types';
import { downloadCSV } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface DataMetadataTabProps {
  catalogue: MetadataIndicator[];
  lang: Language;
  onUpdateCatalogueItem: (id: string, patch: Partial<MetadataIndicator>) => void;
  onAddCatalogueItem: (newItem: MetadataIndicator) => void;
  onImportCatalogue: (items: MetadataIndicator[]) => void;
  onOpenFeedback: (chartTitle: string) => void;
}

export const DataMetadataTab: React.FC<DataMetadataTabProps> = ({
  catalogue,
  lang,
  onUpdateCatalogueItem,
  onAddCatalogueItem,
  onImportCatalogue,
  onOpenFeedback,
}) => {
  const [selectedWorkshopGroup, setSelectedWorkshopGroup] = useState<WorkshopGroupType | 'ALL'>('ALL');
  const [selectedGroupType, setSelectedGroupType] = useState<IndicatorGroupType | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<DataAvailabilityStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChecklistId, setSelectedChecklistId] = useState<string>('IND_OUT_02'); // Default to DM & HT example

  const filteredCatalogue = useMemo(() => {
    return catalogue.filter((item) => {
      if (selectedWorkshopGroup !== 'ALL' && item.workshopGroup !== selectedWorkshopGroup) {
        return false;
      }
      if (selectedGroupType !== 'ALL' && item.group !== selectedGroupType) {
        return false;
      }
      if (selectedStatus !== 'ALL' && item.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.component.toLowerCase().includes(q) ||
          item.indicatorVariables.toLowerCase().includes(q) ||
          item.sourceDataset.toLowerCase().includes(q) ||
          item.picUnit.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalogue, selectedWorkshopGroup, selectedGroupType, selectedStatus, searchQuery]);

  // Stacked bar of status by Workshop Group & Model Module
  const statusByModuleData = useMemo(() => {
    return MODEL_MODULES.map((mod) => {
      const items = catalogue.filter((c) => c.modelModule === mod);
      return {
        module: mod,
        Tersedia: items.filter((i) => i.status === 'Tersedia').length,
        'Tersedia sebagian': items.filter((i) => i.status === 'Tersedia sebagian').length,
        'Tidak tersedia': items.filter((i) => i.status === 'Tidak tersedia').length,
      };
    });
  }, [catalogue]);

  const activeChecklistItem =
    catalogue.find((c) => c.id === selectedChecklistId) ||
    catalogue.find((c) => c.id === 'IND_OUT_02') ||
    catalogue[0];

  const handleExportCatalogueCSV = () => {
    downloadCSV(
      'katalog_indikator_metadata_ilp_2026.csv',
      catalogue.map((c) => ({
        id: c.id,
        group: c.group,
        workshopGroup: c.workshopGroup,
        component: c.component,
        indicatorVariables: c.indicatorVariables,
        operationalDefinition: c.operationalDefinition,
        numerator: c.numerator,
        denominator: c.denominator,
        sourceDataset: c.sourceDataset,
        picUnit: c.picUnit,
        frequency: c.frequency,
        lowestLevel: c.lowestLevel,
        periodAvailable: c.periodAvailable,
        status: c.status,
        gapNotes: c.gapNotes,
        proxyAlternative: c.proxyAlternative,
        followUpAction: c.followUpAction,
        modelModule: c.modelModule,
        linkedParameters: c.linkedParameterIds.join(';'),
      }))
    );
  };

  const handleImportCatalogueFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      try {
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) onImportCatalogue(parsed);
          return;
        }
        // Simple CSV parser updating status, gapNotes, proxyAlternative, followUpAction by indicator id
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) return;
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const idIdx = headers.indexOf('id');
        const statusIdx = headers.indexOf('status');
        const gapIdx = headers.indexOf('gapNotes');
        const actionIdx = headers.indexOf('followUpAction');
        if (idIdx === -1) return;

        const updated = [...catalogue];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          const rowId = cols[idIdx];
          const match = updated.find((u) => u.id === rowId);
          if (match) {
            if (statusIdx !== -1 && cols[statusIdx]) {
              match.status = cols[statusIdx] as DataAvailabilityStatus;
            }
            if (gapIdx !== -1 && cols[gapIdx]) {
              match.gapNotes = cols[gapIdx];
            }
            if (actionIdx !== -1 && cols[actionIdx]) {
              match.followUpAction = cols[actionIdx];
            }
          }
        }
        onImportCatalogue(updated);
      } catch {
        // Ignore malformed import
      }
    };
    reader.readAsText(file);
  };

  const handleAddBlankIndicator = () => {
    const nextNum = catalogue.length + 1;
    const newId = `IND_CUSTOM_${String(nextNum).padStart(2, '0')}`;
    onAddCatalogueItem({
      id: newId,
      group: 'Indikator ILP',
      workshopGroup: 'Kelompok 1: Pusdatin/BKPK/HSI/ILP',
      component: 'Komponen Baru (Hasil Workshop)',
      indicatorVariables: 'Variabel baru hasil diskusi kelompok',
      operationalDefinition: 'Definisi operasional indikator baru',
      numerator: 'Pembilang',
      denominator: 'Penyebut',
      sourceDataset: 'ILP',
      picUnit: 'Pusdatin / Unit Teknis',
      frequency: 'Bulanan',
      lowestLevel: 'Kab/Kota',
      periodAvailable: '2024–2026',
      status: 'Tersedia sebagian',
      yearlyAvailability: {
        '2022': 'Tidak tersedia',
        '2023': 'Tidak tersedia',
        '2024': 'Tersedia sebagian',
        '2025': 'Tersedia sebagian',
        '2026': 'Tersedia sebagian',
      },
      gapNotes: 'Catatan kesenjangan data',
      proxyAlternative: 'Sumber proksi alternatif',
      followUpAction: 'Tindak lanjut pasca-workshop',
      modelModule: 'Kunjungan & pemeriksaan',
      linkedParameterIds: [],
      validationChecklist: {
        definitionNote: 'Tentukan ambang batas dan periode ukur.',
        numeratorCheck: 'Pastikan kasus/individu unik.',
        denominatorCheck: 'Bedakan diperiksa vs diobati vs terdaftar.',
        periodConsistency: 'Periksa konsistensi definisi 2022–2026.',
        aggregationNote: 'Bulanan/tahunan di tingkat kab/kota.',
        duplicationRisk: 'Cek perpindahan pasien antar-faskes.',
        accessProcedure: 'Konfirmasi PIC dan prosedur permohonan data.',
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Expected Data Coverage Panel & Reminder Statements */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-teal-800">
              Workshop Metadata · Jakarta, 18–19 Nov 2026
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'id'
                ? 'Inventori Data & Spesifikasi Cakupan Data Model ILP'
                : 'ILP Model Data Inventory & Expected Data Coverage Specification'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'id'
                ? 'Spesifikasi ideal untuk kalibrasi historis (sebelum vs sesudah ILP) dan parameterisasi baseline 2025. Seluruh spesifikasi dapat disesuaikan dengan data riil yang tersedia di masing-masing unit.'
                : 'Target specification for historical calibration (pre- vs post-ILP) and 2025 baseline parameterization. All parameters adapt to actual data availability.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCatalogueCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Ekspor Katalog (CSV/Excel)' : 'Export Catalogue (CSV)'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
              <FileUp className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Impor Pembaruan Katalog' : 'Import Updated Catalogue'}</span>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleImportCatalogueFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleAddBlankIndicator}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Tambah Indikator' : 'Add Indicator'}</span>
            </button>
          </div>
        </div>

        {/* 5 Expected Data Coverage Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              label: lang === 'id' ? 'Periode Waktu' : 'Target Period',
              val: '2022–2026',
              note: lang === 'id' ? 'Sebelum vs Sesudah ILP' : 'Before vs After ILP launch',
            },
            {
              label: lang === 'id' ? 'Cakupan Geografis' : 'Geographic Scope',
              val: '514 Kab/Kota',
              note: lang === 'id' ? 'Diagregasi ke 38 Provinsi & Nasional' : '38 Provinces & National',
            },
            {
              label: lang === 'id' ? 'Frekuensi Agregasi' : 'Aggregation Frequency',
              val: lang === 'id' ? 'Bulanan (Diutamakan)' : 'Monthly (Preferred)',
              note: lang === 'id' ? 'Tahunan/Triwulanan diterima bila bulanan belum ada' : 'Annual/Quarterly accepted',
            },
            {
              label: lang === 'id' ? 'Unit Analisis' : 'Units of Analysis',
              val: 'Faskes / Kab-Kota / Siklus Hidup',
              note: 'Nasional · Provinsi · Kab/Kota · Faskes · 5 Siklus Hidup',
            },
            {
              label: lang === 'id' ? 'Format Pertukaran' : 'Exchange Format',
              val: 'Excel / CSV Terstruktur',
              note: 'Long format: kab_kota_code, indicator_id, period, value',
            },
          ].map((box, i) => (
            <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] text-slate-500 font-medium">{box.label}</div>
              <div className="text-sm font-bold font-mono text-slate-900">{box.val}</div>
              <div className="text-[11px] text-slate-600 leading-tight">{box.note}</div>
            </div>
          ))}
        </div>

        {/* 3 Methodological Reminder Statements (Clean unboxed / structured cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {VALIDATION_REMINDER_STATEMENTS.map((rem, idx) => (
            <div
              key={rem.id}
              className="p-3 rounded-lg bg-amber-50/50 border border-amber-200/80 space-y-1"
            >
              <div className="text-xs font-bold text-amber-950">
                0{idx + 1}. {lang === 'id' ? rem.titleId : rem.titleEn}
              </div>
              <p className="text-[11px] text-amber-900/90 leading-relaxed">{rem.descId}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Availability Views: Stacked Bar by Module & Heatmap of Indicator x Year (2022-2026) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Peta Ketersediaan Data (2022–2026): Dari ${catalogue.length} komponen indikator, ${catalogue.filter((c) => c.status === 'Tersedia').length} tersedia lengkap, ${catalogue.filter((c) => c.status === 'Tersedia sebagian').length} tersedia sebagian, dan ${catalogue.filter((c) => c.status === 'Tidak tersedia').length} belum tersedia di laporan rutin.`
            : `Data Availability Overview (2022–2026): Out of ${catalogue.length} indicator components, ${catalogue.filter((c) => c.status === 'Tersedia').length} are fully available, ${catalogue.filter((c) => c.status === 'Tersedia sebagian').length} partially available, and ${catalogue.filter((c) => c.status === 'Tidak tersedia').length} not yet in routine systems.`
        }
        subtitle={
          lang === 'id'
            ? 'Kiri: Distribusi status ketersediaan menurut modul pemodelan. Kanan: Peta panas ketersediaan per tahun (2022–2026) sebelum dan sesudah implementasi ILP.'
            : 'Left: Availability status stacked bar by model module. Right: Indicator × Year (2022–2026) availability heatmap across the pre- and post-ILP transition.'
        }
        periodLabel="Cakupan Historis: 2022–2026"
        sourceNote="Pemetaan Workshop Metadata Jakarta (18–19 Nov 2026) lintas Kelompok 1–4."
        csvFilename="ringkasan_ketersediaan_data_2022_2026.csv"
        csvData={catalogue.map((c) => ({
          id: c.id,
          component: c.component,
          modelModule: c.modelModule,
          status: c.status,
          y2022: c.yearlyAvailability['2022'],
          y2023: c.yearlyAvailability['2023'],
          y2024: c.yearlyAvailability['2024'],
          y2025: c.yearlyAvailability['2025'],
          y2026: c.yearlyAvailability['2026'],
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Stacked Bar by Model Module */}
          <div className="lg:col-span-5 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusByModuleData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 20, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="module"
                  width={135}
                  tick={{ fontSize: 10, fill: '#1E293B' }}
                />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Tersedia" stackId="a" fill="#0F766E" />
                <Bar dataKey="Tersedia sebagian" stackId="a" fill="#D97706" />
                <Bar dataKey="Tidak tersedia" stackId="a" fill="#E11D48" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Right: Heatmap of Indicator x Year (2022-2026) */}
          <div className="lg:col-span-7 max-h-80 overflow-y-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">Komponen Indikator</th>
                  <th className="py-2 px-2 font-semibold">Dataset</th>
                  {(['2022', '2023', '2024', '2025', '2026'] as const).map((yr) => (
                    <th key={yr} className="py-2 px-2 font-mono font-semibold text-center">
                      {yr}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCatalogue.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedChecklistId(item.id)}
                    className={`cursor-pointer ${
                      selectedChecklistId === item.id ? 'bg-teal-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-1.5 px-3 font-medium text-slate-900">
                      <span className="font-mono text-[10px] text-slate-500 mr-1.5">
                        {item.id}
                      </span>
                      {item.component}
                    </td>
                    <td className="py-1.5 px-2 text-[11px] text-slate-600">
                      {item.sourceDataset}
                    </td>
                    {(['2022', '2023', '2024', '2025', '2026'] as const).map((yr) => {
                      const st = item.yearlyAvailability[yr];
                      const bg =
                        st === 'Tersedia'
                          ? 'bg-teal-700 text-white'
                          : st === 'Tersedia sebagian'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-200 text-slate-500';
                      const symbol =
                        st === 'Tersedia' ? '✓' : st === 'Tersedia sebagian' ? '◐' : '—';
                      return (
                        <td key={yr} className="py-1.5 px-1.5 text-center font-mono">
                          <span
                            className={`inline-block w-6 py-0.5 rounded text-[10px] font-bold ${bg}`}
                            title={`${yr}: ${st}`}
                          >
                            {symbol}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 3. Validation Checklist Panel (Using the DM Example & Selectable for Any Indicator) */}
      {activeChecklistItem && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <CheckSquare className="w-4 h-4 text-teal-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'id'
                    ? `Daftar Tilik Validasi 7 Dimensi: ${activeChecklistItem.component} (${activeChecklistItem.id})`
                    : `7-Dimension Data Validation Checklist: ${activeChecklistItem.component} (${activeChecklistItem.id})`}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'id'
                    ? 'Klik baris indikator mana pun pada tabel untuk memeriksa daftar tilik validasinya (Default menampilkan contoh acuan DM & HT).'
                    : 'Click any indicator row in the catalogue to inspect its 7-point validation checklist (Defaults to the DM & HT benchmark example).'}
                </p>
              </div>
            </div>

            <select
              value={activeChecklistItem.id}
              onChange={(e) => setSelectedChecklistId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-900"
            >
              {catalogue.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} – {c.component}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              {
                title: '1. Definisi (Ambang Batas & Periode Ukur)',
                content: activeChecklistItem.validationChecklist.definitionNote,
              },
              {
                title: '2. Pembilang (Numerator)',
                content: activeChecklistItem.validationChecklist.numeratorCheck,
              },
              {
                title: '3. Penyebut (Diperiksa vs Diobati vs Terdaftar)',
                content: activeChecklistItem.validationChecklist.denominatorCheck,
              },
              {
                title: '4. Konsistensi Periode (2022–2026)',
                content: activeChecklistItem.validationChecklist.periodConsistency,
              },
              {
                title: '5. Agregasi (Bulanan/Tahunan; Kab-Kota/Faskes)',
                content: activeChecklistItem.validationChecklist.aggregationNote,
              },
              {
                title: '6. Risiko Duplikasi (Pasien Unik vs Kunjungan)',
                content: activeChecklistItem.validationChecklist.duplicationRisk,
              },
              {
                title: '7. Akses Data (PIC, Format & Prosedur)',
                content: activeChecklistItem.validationChecklist.accessProcedure,
              },
              {
                title: '8. Keterhubungan Modul & Parameter Model',
                content: `Modul: ${activeChecklistItem.modelModule} · Parameter: ${
                  activeChecklistItem.linkedParameterIds.length > 0
                    ? activeChecklistItem.linkedParameterIds.join(', ')
                    : 'Input Baseline / Validasi'
                }`,
              },
            ].map((dim, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1"
              >
                <div className="font-bold text-slate-900">{dim.title}</div>
                <p className="text-slate-600 leading-relaxed">{dim.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Full Editable Indicator Catalogue Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'id'
              ? `Katalog Indikator Lengkap (${filteredCatalogue.length} dari ${catalogue.length} Komponen Indikator)`
              : `Complete Editable Indicator Catalogue (${filteredCatalogue.length} of ${catalogue.length} Indicator Components)`}
          </h3>

          {/* Workshop Group Filter (Kelompok 1-4) & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari indikator / PIC / dataset...' : 'Search indicators...'}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={selectedWorkshopGroup}
              onChange={(e) =>
                setSelectedWorkshopGroup(e.target.value as WorkshopGroupType | 'ALL')
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-medium"
            >
              <option value="ALL">Semua Kelompok Workshop (1–4)</option>
              {WORKSHOP_GROUPS.map((wg) => (
                <option key={wg} value={wg}>
                  {wg}
                </option>
              ))}
            </select>

            <select
              value={selectedGroupType}
              onChange={(e) =>
                setSelectedGroupType(e.target.value as IndicatorGroupType | 'ALL')
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">Semua Grup Indikator</option>
              <option value="Indikator ILP">Indikator ILP (19)</option>
              <option value="Indikator Outcome Program">Indikator Outcome Program (7)</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as DataAvailabilityStatus | 'ALL')
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">Semua Status Ketersediaan</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Tersedia sebagian">Tersedia sebagian</option>
              <option value="Tidak tersedia">Tidak tersedia</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[600px]">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 z-10">
              <tr>
                <th className="py-2.5 px-3 font-semibold min-w-[140px]">Grup & Komponen</th>
                <th className="py-2.5 px-3 font-semibold min-w-[200px]">Indikator / Variabel</th>
                <th className="py-2.5 px-3 font-semibold min-w-[220px]">Definisi Operasional, Pembilang & Penyebut</th>
                <th className="py-2.5 px-3 font-semibold min-w-[165px]">Dataset Sumber & PIC</th>
                <th className="py-2.5 px-2.5 font-semibold min-w-[120px]">Frekuensi, Level & Periode</th>
                <th className="py-2.5 px-2.5 font-semibold min-w-[140px]">Status Ketersediaan</th>
                <th className="py-2.5 px-3 font-semibold min-w-[210px]">Catatan Gap & Sumber Proksi</th>
                <th className="py-2.5 px-3 font-semibold min-w-[180px]">Tindak Lanjut & Modul Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCatalogue.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => setSelectedChecklistId(item.id)}
                  className={`align-top ${
                    selectedChecklistId === item.id ? 'bg-teal-50/40' : 'hover:bg-slate-50'
                  }`}
                >
                  {/* Group & Component */}
                  <td className="py-2.5 px-3">
                    <div className="text-[10px] font-mono text-slate-500">
                      {item.id} · {item.group}
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">{item.component}</div>
                    <div className="text-[10px] text-teal-800 mt-1">{item.workshopGroup}</div>
                  </td>

                  {/* Indicator Variables */}
                  <td className="py-2.5 px-3 text-slate-800 leading-relaxed">
                    {item.indicatorVariables}
                  </td>

                  {/* Operational Definition, Numerator, Denominator */}
                  <td className="py-2.5 px-3 space-y-1 text-slate-700">
                    <p className="leading-snug">{item.operationalDefinition}</p>
                    <div className="text-[11px] text-slate-600">
                      <strong>Pembilang:</strong> {item.numerator}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Penyebut:</strong> {item.denominator}
                    </div>
                  </td>

                  {/* Source Dataset (Editable Dropdown) & PIC */}
                  <td className="py-2.5 px-3 space-y-1.5">
                    <select
                      value={item.sourceDataset}
                      onChange={(e) =>
                        onUpdateCatalogueItem(item.id, { sourceDataset: e.target.value })
                      }
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-md font-medium text-slate-900"
                    >
                      {SOURCE_DATASETS.map((ds) => (
                        <option key={ds} value={ds}>
                          {ds}
                        </option>
                      ))}
                    </select>
                    <div className="text-[11px] text-slate-600">
                      <strong>PIC:</strong> {item.picUnit}
                    </div>
                  </td>

                  {/* Frequency, Lowest Level, Period */}
                  <td className="py-2.5 px-2.5 text-slate-700 space-y-0.5">
                    <div>
                      <strong>Frek:</strong> {item.frequency}
                    </div>
                    <div>
                      <strong>Level:</strong> {item.lowestLevel}
                    </div>
                    <div className="font-mono text-[11px]">
                      <strong>Periode:</strong> {item.periodAvailable}
                    </div>
                  </td>

                  {/* Editable Status */}
                  <td className="py-2.5 px-2.5">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpdateCatalogueItem(item.id, {
                          status: e.target.value as DataAvailabilityStatus,
                        })
                      }
                      className={`w-full px-2 py-1 text-xs font-semibold rounded-md border ${
                        item.status === 'Tersedia'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : item.status === 'Tersedia sebagian'
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                      }`}
                    >
                      <option value="Tersedia">Tersedia</option>
                      <option value="Tersedia sebagian">Tersedia sebagian</option>
                      <option value="Tidak tersedia">Tidak tersedia</option>
                    </select>
                  </td>

                  {/* Editable Gap Notes & Proxy */}
                  <td className="py-2.5 px-3 space-y-1.5">
                    <textarea
                      rows={2}
                      value={item.gapNotes}
                      onChange={(e) =>
                        onUpdateCatalogueItem(item.id, { gapNotes: e.target.value })
                      }
                      className="w-full p-1.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-700"
                    />
                    <div className="text-[11px] text-slate-600">
                      <strong>Proksi:</strong> {item.proxyAlternative}
                    </div>
                  </td>

                  {/* Follow-up Action & Model Module */}
                  <td className="py-2.5 px-3 space-y-1.5">
                    <select
                      value={item.modelModule}
                      onChange={(e) =>
                        onUpdateCatalogueItem(item.id, {
                          modelModule: e.target.value as ModelModuleId,
                        })
                      }
                      className="w-full px-2 py-1 text-xs bg-slate-50 border border-slate-300 rounded-md font-semibold text-teal-900"
                    >
                      {MODEL_MODULES.map((m) => (
                        <option key={m} value={m}>
                          Modul: {m}
                        </option>
                      ))}
                    </select>
                    <div className="text-[11px] text-slate-600 leading-snug">
                      {item.followUpAction}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
