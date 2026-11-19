import React, { useState } from 'react';
import { Download, MessageSquarePlus, Send, Trash2, X } from 'lucide-react';
import { Language } from '../model/types';
import { downloadCSV } from '../utils/format';

export interface WorkshopFeedbackEntry {
  id: string;
  timestamp: string;
  reviewerUnit: string;
  referredTabOrChart: string;
  q1RightQuestions: string;
  q2WhatIsMissing: string;
  q3ComponentLinksAccurate: string;
  q4DataToTestModel: string;
}

interface FeedbackDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTabLabel: string;
  focusedChartTitle: string | null;
  lang: Language;
  entries: WorkshopFeedbackEntry[];
  onAddEntry: (entry: WorkshopFeedbackEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export const FeedbackDrawer: React.FC<FeedbackDrawerProps> = ({
  isOpen,
  onClose,
  activeTabLabel,
  focusedChartTitle,
  lang,
  entries,
  onAddEntry,
  onDeleteEntry,
}) => {
  const [reviewerUnit, setReviewerUnit] = useState('Dit. Takelkesmas / Kemenkes');
  const [referredTarget, setReferredTarget] = useState('');
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('');
  const [q4, setQ4] = useState('');

  if (!isOpen) return null;

  const effectiveTarget =
    referredTarget.trim() ||
    (focusedChartTitle ? `${activeTabLabel} — ${focusedChartTitle}` : activeTabLabel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q1.trim() && !q2.trim() && !q3.trim() && !q4.trim()) return;

    const newEntry: WorkshopFeedbackEntry = {
      id: `FB_${Date.now()}`,
      timestamp: new Date().toISOString(),
      reviewerUnit: reviewerUnit.trim() || 'Peserta Workshop',
      referredTabOrChart: effectiveTarget,
      q1RightQuestions: q1.trim(),
      q2WhatIsMissing: q2.trim(),
      q3ComponentLinksAccurate: q3.trim(),
      q4DataToTestModel: q4.trim(),
    };

    onAddEntry(newEntry);
    setQ1('');
    setQ2('');
    setQ3('');
    setQ4('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
      <div className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-teal-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {lang === 'id'
                  ? 'Panel Masukan & Tinjauan Pakar Workshop ILP'
                  : 'Workshop Reviewer Q&A Feedback Panel'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Workshop Metadata & Pemodelan ILP · Simpan di memori & ekspor ke CSV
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

        {/* Form & Saved Entries */}
        <div className="p-5 overflow-y-auto flex-1 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'id' ? 'Unit / Instansi Peninjau' : 'Reviewer Unit / Directorate'}
                </label>
                <input
                  type="text"
                  value={reviewerUnit}
                  onChange={(e) => setReviewerUnit(e.target.value)}
                  placeholder="Mis. Pusdatin / BKPK / Dit. P2PTM / UGM"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'id' ? 'Tab / Grafik Acuan' : 'Referenced Tab / Chart'}
                </label>
                <input
                  type="text"
                  value={effectiveTarget}
                  onChange={(e) => setReferredTarget(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium text-teal-900"
                />
              </div>
            </div>

            {/* Question Group 1 */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-900">
                1. Apakah kita mengajukan pertanyaan yang tepat?
              </label>
              <p className="text-[11px] text-slate-500">
                Keputusan ILP dalam 1–2 tahun ke depan; luaran (output) mana yang paling penting untuk perencanaan dan penganggaran (BOK/APBN/APBD)?
              </p>
              <textarea
                rows={2}
                value={q1}
                onChange={(e) => setQ1(e.target.value)}
                placeholder="Tulis masukan mengenai pertanyaan kebijakan & indikator luaran..."
                className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            {/* Question Group 2 */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-900">
                2. Apa yang belum ada?
              </label>
              <p className="text-[11px] text-slate-500">
                Komponen, jenis pemeriksaan skrining, atau area kesehatan yang belum tercakup; biaya atau pembayar yang terlewat (mis. variasi insentif kader atau Dana Desa).
              </p>
              <textarea
                rows={2}
                value={q2}
                onChange={(e) => setQ2(e.target.value)}
                placeholder="Tulis masukan mengenai komponen/pemeriksaan/biaya yang belum tercakup..."
                className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            {/* Question Group 3 */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-900">
                3. Apakah hubungan antarkomponen sudah akurat?
              </label>
              <p className="text-[11px] text-slate-500">
                Atribut mana yang paling membatasi rujukan dan pengobatan; apa yang terjadi di lapangan ketika waktu kerja nakes habis (layanan tertunda, pemeriksaan dikurangi, atau pelimpahan tugas ke kader)?
              </p>
              <textarea
                rows={2}
                value={q3}
                onChange={(e) => setQ3(e.target.value)}
                placeholder="Tulis masukan mengenai mekanisme kaskade & kapasitas waktu nakes..."
                className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            {/* Question Group 4 */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-900">
                4. Data apa yang dapat menguji model?
              </label>
              <p className="text-[11px] text-slate-500">
                Sistem rutin mana yang menyimpan data tersebut, siapa PIC yang dapat memberikan akses, dan bagaimana ketersediaan data biaya riil ILP?
              </p>
              <textarea
                rows={2}
                value={q4}
                onChange={(e) => setQ4(e.target.value)}
                placeholder="Tulis masukan mengenai sumber data validasi & kontak PIC..."
                className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Simpan Masukan Peninjau' : 'Save Reviewer Feedback'}</span>
            </button>
          </form>

          {/* Recorded Entries List */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800">
                {lang === 'id'
                  ? `Daftar Masukan Tersimpan (${entries.length})`
                  : `Recorded Feedback Entries (${entries.length})`}
              </h3>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCSV(
                      'masukan_workshop_model_ilp.csv',
                      entries.map((e) => ({ ...e }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor CSV</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">{entry.reviewerUnit}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="font-mono text-[11px] text-teal-800">
                        {entry.referredTabOrChart}
                      </span>
                      <div className="text-[10px] font-mono text-slate-400">
                        {new Date(entry.timestamp).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {entry.q1RightQuestions && (
                    <div>
                      <strong className="text-slate-700">1. Pertanyaan Kebijakan:</strong>{' '}
                      <span className="text-slate-600">{entry.q1RightQuestions}</span>
                    </div>
                  )}
                  {entry.q2WhatIsMissing && (
                    <div>
                      <strong className="text-slate-700">2. Belum Ada:</strong>{' '}
                      <span className="text-slate-600">{entry.q2WhatIsMissing}</span>
                    </div>
                  )}
                  {entry.q3ComponentLinksAccurate && (
                    <div>
                      <strong className="text-slate-700">3. Hubungan & Kapasitas:</strong>{' '}
                      <span className="text-slate-600">{entry.q3ComponentLinksAccurate}</span>
                    </div>
                  )}
                  {entry.q4DataToTestModel && (
                    <div>
                      <strong className="text-slate-700">4. Data Penguji:</strong>{' '}
                      <span className="text-slate-600">{entry.q4DataToTestModel}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
