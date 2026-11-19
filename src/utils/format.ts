import { Language, QuantileEstimate } from '../model/types';

export function formatNumber(n: number, lang: Language = 'id', decimals = 0): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactNumber(n: number, lang: Language = 'id'): string {
  const abs = Math.abs(n);
  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  if (abs >= 1_000_000) {
    return `${(n / 1_000_000).toLocaleString(locale, { maximumFractionDigits: 2 })} ${lang === 'id' ? 'juta' : 'M'}`;
  }
  if (abs >= 1_000) {
    return `${(n / 1_000).toLocaleString(locale, { maximumFractionDigits: 1 })} ${lang === 'id' ? 'ribu' : 'k'}`;
  }
  return Math.round(n).toLocaleString(locale);
}

export function formatRupiah(amount: number, lang: Language = 'id'): string {
  const abs = Math.abs(amount);
  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  if (abs >= 1_000_000_000_000) {
    return `Rp ${(amount / 1_000_000_000_000).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${lang === 'id' ? 'Triliun' : 'T'}`;
  }
  if (abs >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${lang === 'id' ? 'Miliar' : 'B'}`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toLocaleString(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} ${lang === 'id' ? 'Juta' : 'M'}`;
  }
  return `Rp ${Math.round(amount).toLocaleString(locale)}`;
}

export function formatQuantile(
  q: QuantileEstimate,
  lang: Language = 'id',
  isRupiah = false,
  unit = ''
): { primary: string; interval: string } {
  if (isRupiah) {
    return {
      primary: formatRupiah(q.median, lang),
      interval: `95% UI: ${formatRupiah(q.low95, lang)} – ${formatRupiah(q.high95, lang)}`,
    };
  }
  const unitSuffix = unit ? ` ${unit}` : '';
  return {
    primary: `${formatNumber(Math.round(q.median), lang)}${unitSuffix}`,
    interval: `95% UI: ${formatNumber(Math.round(q.low95), lang)} – ${formatNumber(Math.round(q.high95), lang)}${unitSuffix}`,
  };
}

export function downloadCSV(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r[h] ?? '';
          const str = String(val).replace(/"/g, '""');
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str}"`
            : str;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadElementAsPNG(containerEl: HTMLElement | null, filename: string, titleText: string) {
  if (!containerEl) return;
  const svgEl = containerEl.querySelector('svg');
  const canvas = document.createElement('canvas');
  const width = 1000;
  const height = 560;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(titleText.slice(0, 95), 32, 42);

  ctx.fillStyle = '#64748B';
  ctx.font = '12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Model Sistem Kesehatan ILP – Kemenkes RI (Illustrative / Synthetic Model Output)', 32, 64);

  const finalizeDownload = () => {
    const link = document.createElement('a');
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (svgEl) {
    const clonedSvg = svgEl.cloneNode(true) as SVGSVGElement;
    const bbox = svgEl.getBoundingClientRect();
    clonedSvg.setAttribute('width', String(bbox.width || 900));
    clonedSvg.setAttribute('height', String(bbox.height || 420));
    const svgData = new XMLSerializer().serializeToString(clonedSvg);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 32, 84, width - 64, height - 110);
      URL.revokeObjectURL(url);
      finalizeDownload();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      finalizeDownload();
    };
    img.src = url;
  } else {
    ctx.fillStyle = '#334155';
    ctx.font = '14px "JetBrains Mono", monospace';
    const textLines = containerEl.innerText.split('\n').slice(0, 18);
    textLines.forEach((line, idx) => {
      ctx.fillText(line.slice(0, 110), 32, 100 + idx * 24);
    });
    finalizeDownload();
  }
}
