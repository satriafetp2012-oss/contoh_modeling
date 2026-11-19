import React, { useRef, useState } from 'react';
import { Download, Image as ImageIcon, Info, MessageSquarePlus } from 'lucide-react';
import { Language } from '../model/types';
import { t } from '../i18n';
import { downloadCSV, downloadElementAsPNG } from '../utils/format';

interface ChartCardProps {
  findingTitle: string;
  subtitle?: string;
  periodLabel: string;
  sourceNote: string;
  csvFilename: string;
  csvData: Record<string, string | number | boolean | null | undefined>[];
  lang: Language;
  onOpenFeedbackForChart?: (chartTitle: string) => void;
  children: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  findingTitle,
  subtitle,
  periodLabel,
  sourceNote,
  csvFilename,
  csvData,
  lang,
  onOpenFeedbackForChart,
  children,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dict = t(lang);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="space-y-1 max-w-3xl">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{periodLabel}</span>
            <span aria-hidden="true">·</span>
            <span>source = "synthetic"</span>
          </div>
          <h3 className="text-base font-semibold text-slate-900 leading-snug">
            {findingTitle}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-600 leading-relaxed">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          <button
            type="button"
            onClick={() => setShowTooltip((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            title={dict.common.sourceAssumptions}
          >
            <Info className="w-3.5 h-3.5 text-teal-700" />
            <span>{dict.common.sourceAssumptions}</span>
          </button>

          <button
            type="button"
            onClick={() => downloadCSV(csvFilename, csvData)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            title={dict.common.downloadCSV}
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => downloadElementAsPNG(bodyRef.current, csvFilename, findingTitle)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            title={dict.common.downloadPNG}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          {onOpenFeedbackForChart && (
            <button
              type="button"
              onClick={() => onOpenFeedbackForChart(findingTitle)}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              title={dict.feedbackBtn}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
          )}

          {showTooltip && (
            <div className="absolute right-0 top-10 z-30 w-80 sm:w-96 p-3.5 bg-slate-900 text-slate-100 text-xs rounded-xl shadow-lg border border-slate-700 leading-relaxed">
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-700 font-semibold text-teal-300">
                <span>{dict.common.sourceAssumptions}</span>
                <button
                  type="button"
                  onClick={() => setShowTooltip(false)}
                  className="text-slate-400 hover:text-white px-1"
                >
                  ✕
                </button>
              </div>
              <p>{sourceNote}</p>
            </div>
          )}
        </div>
      </div>

      <div ref={bodyRef} className="w-full">
        {children}
      </div>
    </section>
  );
};
