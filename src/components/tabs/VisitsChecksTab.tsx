import React, { useState } from 'react';
import { CheckCircle2, Layers } from 'lucide-react';
import {
  CHECK_MATRIX,
  HEALTH_AREA_COLORS,
  LIFE_STAGES,
  PLATFORMS,
} from '../../data/parameters';
import { Language, SimulationOutput } from '../../model/types';
import { t } from '../../i18n';
import { formatCompactNumber, formatNumber, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface VisitsChecksTabProps {
  output: SimulationOutput;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

export const VisitsChecksTab: React.FC<VisitsChecksTabProps> = ({
  output,
  lang,
  onOpenFeedback,
}) => {
  const dict = t(lang);
  const [heatmapMetric, setHeatmapMetric] = useState<'peopleSeen' | 'uniqueVisits'>('uniqueVisits');
  const vp = output.visitCountingProof;

  // Flatten coverage matrix for CSV export & max value calculation
  const flatHeatmapRows: Record<string, string | number>[] = [];
  let maxCellVal = 1;

  for (const ls of LIFE_STAGES) {
    for (const pf of PLATFORMS) {
      const cell = output.coverageMatrix[ls][pf];
      const val = cell[heatmapMetric];
      if (val > maxCellVal) maxCellVal = val;
      flatHeatmapRows.push({
        lifeStage: dict.lifeStages[ls],
        platform: dict.platforms[pf],
        peopleSeen: Math.round(cell.peopleSeen),
        uniqueVisits: Math.round(cell.uniqueVisits),
        checksPerformed: Math.round(cell.checksPerformed),
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Heatmap of Life Stage x Platform */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Peta Panas Kunjungan Siklus Hidup × Platform: Pembukaan posyandu & pustu seluruh umur memperluas jangkauan warga dewasa dan lansia di tingkat komunitas (Tahun ${output.config.horizonYear}).`
            : `Life Stage × Platform Coverage Heatmap: Opening posyandu and pustu to all ages expands adult and older adult reach at community level (Year ${output.config.horizonYear}).`
        }
        subtitle={
          lang === 'id'
            ? 'Rumus cakupan: Orang dilayani = Populasi siklus hidup × Proporsi berkunjung minimal 1x/tahun; Kunjungan unik = Orang dilayani × Frekuensi kunjungan/orang.'
            : 'Coverage formula: People seen = Life-stage population × Share seen ≥1x/year; Unique visits = People seen × Visits per person.'
        }
        periodLabel={`Tahun Evaluasi: ${output.config.horizonYear}`}
        sourceNote="Dihitung dari populasi 5 siklus hidup × proporsi jangkauan 5 platform layanan primer (Kunjungan rumah kader, Posyandu, Pustu, Puskesmas, CKG)."
        csvFilename={`heatmap_kunjungan_siklus_hidup_${output.config.horizonYear}.csv`}
        csvData={flatHeatmapRows}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setHeatmapMetric('uniqueVisits')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                heatmapMetric === 'uniqueVisits'
                  ? 'bg-white text-teal-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'id' ? 'Kunjungan Unik / Tahun' : 'Unique Visits / Year'}
            </button>
            <button
              type="button"
              onClick={() => setHeatmapMetric('peopleSeen')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                heatmapMetric === 'peopleSeen'
                  ? 'bg-white text-teal-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'id' ? 'Orang Unik Dilayani / Tahun' : 'Unique People Seen / Year'}
            </button>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {lang === 'id' ? 'Satuan: kunjungan atau orang unik/tahun' : 'Unit: unique visits or people/year'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2.5 px-3 text-left font-semibold">
                  {lang === 'id' ? 'Siklus Hidup \\ Platform' : 'Life Stage \\ Platform'}
                </th>
                {PLATFORMS.map((pf) => (
                  <th key={pf} className="py-2.5 px-3 text-right font-semibold">
                    {dict.platforms[pf]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {LIFE_STAGES.map((ls) => (
                <tr key={ls}>
                  <td className="py-3 px-3 font-semibold text-slate-900 bg-slate-50/60 whitespace-nowrap">
                    {dict.lifeStages[ls]}
                  </td>
                  {PLATFORMS.map((pf) => {
                    const cell = output.coverageMatrix[ls][pf];
                    const val = cell[heatmapMetric];
                    const intensity = Math.min(1, Math.max(0.06, val / maxCellVal));
                    return (
                      <td
                        key={pf}
                        className="py-3 px-3 text-right font-mono tabular-nums border-l border-slate-100 transition-colors"
                        style={{
                          backgroundColor: `rgba(15, 118, 110, ${intensity * 0.26})`,
                        }}
                      >
                        <div className="font-bold text-slate-900">
                          {formatCompactNumber(val, lang)}
                        </div>
                        <div className="text-[10px] text-slate-600">
                          {formatNumber(Math.round(cell.checksPerformed), lang)} cek
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* 2. Illustration: "Satu kunjungan, beberapa kondisi" (Visit-Counted-Once Rule) */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Satu Kunjungan, Beberapa Kondisi: Penghitungan kunjungan terintegrasi mencegah hitung ganda ${formatCompactNumber(vp.naiveSumAcrossConditions - vp.integratedUniqueVisits, lang)} kunjungan dan menghemat ${formatNumber(vp.hoursSavedByIntegration, lang)} jam kerja kader/tahun.`
            : `One Visit, Multiple Conditions: Integrated visit accounting prevents double-counting ${formatCompactNumber(vp.naiveSumAcrossConditions - vp.integratedUniqueVisits, lang)} visits and saves ${formatNumber(vp.hoursSavedByIntegration, lang)} kader hours/year.`
        }
        subtitle={
          lang === 'id'
            ? 'Aturan invarian model: Kunjungan dihitung SATU KALI berapa pun jumlah pemeriksaan skrining yang dilakukan pada kunjungan tersebut.'
            : 'Model invariant rule: A visit is counted ONCE regardless of how many screening checks are performed during that visit.'
        }
        periodLabel={`Tahun Evaluasi: ${output.config.horizonYear}`}
        sourceNote="Waktu kader per kunjungan terintegrasi = menit tetap kunjungan (14 menit, dihitung sekali) + Σ menit per jenis pemeriksaan."
        csvFilename="bukti_satu_kunjungan_beberapa_kondisi.csv"
        csvData={[
          {
            method: 'Model Terintegrasi ILP (Dihitung Sekali / Visit Counted Once)',
            countedVisits: vp.integratedUniqueVisits,
            kaderHoursRequired: vp.kaderHoursIntegrated,
            formula: 'Menit Tetap (1x) + (Menit Cek TB + Menit Tensi + Menit GDS + Menit Jiwa)',
          },
          {
            method: 'Kaskade Vertikal Terpisah (Jika Dihitung Per Penyakit)',
            countedVisits: vp.naiveSumAcrossConditions,
            kaderHoursRequired: vp.kaderHoursNaiveSeparate,
            formula: '4x Menit Tetap + Menit Cek Masing-Masing Program Vertikal',
          },
        ]}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Integrated ILP Visit */}
          <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-teal-950 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-teal-700" />
                <span>
                  {lang === 'id'
                    ? 'A. Pendekatan Terintegrasi ILP (Dihitung 1 Kunjungan)'
                    : 'A. Integrated ILP Approach (Counted as 1 Visit)'}
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-teal-800">
                1 Kunjungan Unik
              </span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Seorang warga dewasa/lansia hadir di Posyandu Siklus Hidup atau dikunjungi kader di rumah. Waktu pendaftaran, anamnesis dasar, dan perjalanan kader hanya dihitung SATU KALI:'
                : 'An adult or older adult attends an all-age Posyandu or receives a kader home visit. Travel, registration, and rapport time is charged ONCE:'}
            </p>

            <div className="p-3 bg-white rounded-lg border border-teal-200 font-mono text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between text-slate-800">
                <span>1× Waktu tetap kunjungan (registrasi/edukasi)</span>
                <strong>14,0 mnt</strong>
              </div>
              <div className="flex justify-between text-amber-800">
                <span>+ Skrining gejala TB (Model TB)</span>
                <span>3,5 mnt</span>
              </div>
              <div className="flex justify-between text-blue-800">
                <span>+ Tensi & Gula Darah GDS (Model HT/DM)</span>
                <span>9,5 mnt</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>+ Skrining Indera & Jiwa SRQ-20 (Non-model)</span>
                <span>12,5 mnt</span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-teal-900">
                <span>Total Waktu 1 Kunjungan Terintegrasi (4 Cek)</span>
                <span>39,5 mnt</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <div className="text-[11px] text-slate-500">
                  {lang === 'id' ? 'Total Kunjungan Unik' : 'Total Unique Visits'}
                </div>
                <div className="text-base font-bold font-mono text-slate-900 tabular-nums">
                  {formatCompactNumber(vp.integratedUniqueVisits, lang)}
                </div>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <div className="text-[11px] text-slate-500">
                  {lang === 'id' ? 'Total Jam Kerja Kader' : 'Total Kader Hours'}
                </div>
                <div className="text-base font-bold font-mono text-teal-800 tabular-nums">
                  {formatCompactNumber(vp.kaderHoursIntegrated, lang)} {dict.common.unitHours}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Separate Vertical Cascade Counting */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Layers className="w-4 h-4 text-slate-600" />
                <span>
                  {lang === 'id'
                    ? 'B. Penghitungan Kaskade Terpisah (Pra-Integrasi)'
                    : 'B. Separate Vertical Cascade Counting'}
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-amber-800">
                4 Kunjungan Terpisah
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {lang === 'id'
                ? 'Jika setiap program vertikal mengadakan pos/kunjungan sendiri-sendiri (Posbindu PTM, Investigasi Kontak TB, Posyandu Lansia), waktu tetap kunjungan terhitung berulang kali:'
                : 'When vertical programmes run separate encounters or count each condition independently, fixed visit overhead is multiplied across every check:'}
            </p>

            <div className="p-3 bg-white rounded-lg border border-slate-200 font-mono text-xs space-y-1.5 tabular-nums text-slate-600">
              <div className="flex justify-between">
                <span>Kunjungan 1 (TB: 14,0 + 3,5 mnt)</span>
                <span>17,5 mnt</span>
              </div>
              <div className="flex justify-between">
                <span>Kunjungan 2 (Hipertensi: 14,0 + 4,0 mnt)</span>
                <span>18,0 mnt</span>
              </div>
              <div className="flex justify-between">
                <span>Kunjungan 3 (Diabetes: 14,0 + 5,5 mnt)</span>
                <span>19,5 mnt</span>
              </div>
              <div className="flex justify-between">
                <span>Kunjungan 4 (Indera/Jiwa: 14,0 + 12,5 mnt)</span>
                <span>26,5 mnt</span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-800">
                <span>Total Waktu Jika Terpisah (4× Overhead)</span>
                <span>81,5 mnt</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <div className="text-[11px] text-slate-500">
                  {lang === 'id' ? 'Kunjungan Jika Dihitung Terpisah' : 'Naive Separate Visits'}
                </div>
                <div className="text-base font-bold font-mono text-slate-700 tabular-nums">
                  {formatCompactNumber(vp.naiveSumAcrossConditions, lang)}
                </div>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <div className="text-[11px] text-slate-500">
                  {lang === 'id' ? 'Waktu Dihemat oleh Integrasi ILP' : 'Time Saved by Integration'}
                </div>
                <div className="text-base font-bold font-mono text-emerald-700 tabular-nums">
                  +{formatCompactNumber(vp.hoursSavedByIntegration, lang)} {dict.common.unitHours}
                </div>
              </div>
            </div>
          </div>
        </div>
      </ChartCard>

      {/* 3. Check Matrix Table with "+" on checks added by ILP and color by disease model */}
      <ChartCard
        findingTitle={
          lang === 'id'
            ? 'Matriks Pemeriksaan Skrining ILP (Siklus Hidup × Platform × Jenis Pemeriksaan): Tanda "+" menunjukkan pemeriksaan yang ditambahkan oleh ILP.'
            : 'ILP Screening Check Matrix (Life Stage × Platform × Check Type): "+" marks checks added by ILP; colored by target disease model.'
        }
        subtitle={
          lang === 'id'
            ? 'Pemeriksaan yang tidak masuk ke model penyakit (Penglihatan/Pendengaran, Gigi, Kesehatan Jiwa SRQ-20) tetap dihitung penuh dalam beban waktu kerja nakes/kader dan biaya BMHP.'
            : 'Checks that feed no disease model (Vision/Hearing, Dental, Mental Health SRQ-20) count toward staff/kader workload and supply costs.'
        }
        periodLabel="Struktur Model 2025–2035"
        sourceNote="Disusun dari Juknis Integrasi Layanan Primer (ILP) & Paket Cek Kesehatan Gratis (CKG) Kemenkes RI."
        csvFilename="matriks_pemeriksaan_ilp.csv"
        csvData={CHECK_MATRIX.map((c) => ({
          id: c.id,
          name: lang === 'id' ? c.nameId : c.nameEn,
          addedByILP: c.addedByILP ? '+ (Ditambahkan ILP)' : 'Layanan Dasar Eksisting',
          feedsModel: c.feedsModel,
          minutesPerCheck: c.minutesPerCheck,
          supplyCostRupiah: c.supplyCostRupiah,
          cadre: dict.cadres[c.cadre],
          cellCount: c.applicableCells.length,
        }))}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Jenis Pemeriksaan / Skrining</th>
                <th className="py-2.5 px-3 font-semibold">Status ILP</th>
                <th className="py-2.5 px-3 font-semibold">Model Penyakit Tujuan</th>
                <th className="py-2.5 px-3 font-semibold">Pelaksana</th>
                <th className="py-2.5 px-3 font-semibold text-right">Durasi (Menit)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Biaya BMHP</th>
                {LIFE_STAGES.map((ls) => (
                  <th key={ls} className="py-2.5 px-2 font-semibold text-center">
                    {dict.lifeStages[ls].split(' ')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {CHECK_MATRIX.map((chk) => {
                const color = HEALTH_AREA_COLORS[chk.feedsModel];
                return (
                  <tr key={chk.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {chk.addedByILP && (
                        <span className="font-mono font-bold text-teal-700 mr-1.5">+</span>
                      )}
                      {lang === 'id' ? chk.nameId : chk.nameEn}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">
                      {chk.addedByILP
                        ? lang === 'id'
                          ? '+ Ditambahkan ILP'
                          : '+ Added by ILP'
                        : lang === 'id'
                          ? 'Standar Dasar'
                          : 'Baseline Standard'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold" style={{ color }}>
                      <span
                        className="inline-block w-2 h-2 rounded-xs mr-1.5 align-middle"
                        style={{ backgroundColor: color }}
                      />
                      {chk.feedsModel === 'none'
                        ? lang === 'id'
                          ? 'Hanya Waktu & BMHP (Non-Model)'
                          : 'Time & Supplies Only (No Disease Model)'
                        : chk.feedsModel}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{dict.cadres[chk.cadre]}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatNumber(chk.minutesPerCheck, lang, 1)} mnt
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatRupiah(chk.supplyCostRupiah, lang)}
                    </td>
                    {LIFE_STAGES.map((ls) => {
                      const platformsForStage = chk.applicableCells
                        .filter((c) => c.lifeStage === ls)
                        .map((c) => c.platform);
                      const hasAny = platformsForStage.length > 0;
                      return (
                        <td
                          key={ls}
                          className="py-2.5 px-2 text-center font-mono tabular-nums"
                        >
                          {hasAny ? (
                            <span
                              className="font-bold"
                              style={{ color }}
                              title={platformsForStage.map((p) => dict.platforms[p]).join(', ')}
                            >
                              {chk.addedByILP ? `+ (${platformsForStage.length})` : `✓ (${platformsForStage.length})`}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      );
                    })}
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
