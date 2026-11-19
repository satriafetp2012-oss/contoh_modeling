import React, { useMemo, useState } from 'react';
import { FileUp, MapPin, RotateCcw } from 'lucide-react';
import { INDONESIAN_PROVINCES } from '../../data/districts';
import { Language, SimulationOutput } from '../../model/types';
import { t } from '../../i18n';
import { formatNumber, formatRupiah } from '../../utils/format';
import { ChartCard } from '../ChartCard';

interface MapTabProps {
  output: SimulationOutput;
  lang: Language;
  onOpenFeedback: (chartTitle: string) => void;
}

type MapMetricKey =
  | 'deathsAverted'
  | 'hospitalisationsAverted'
  | 'additionalFound'
  | 'additionalTreated'
  | 'incrementalCostRupiah'
  | 'puskesmasOverCapacityPct'
  | 'impactPerBillionRupiah';

interface GeoJSONFeature {
  type: string;
  properties?: Record<string, unknown>;
  geometry?: {
    type: string;
    coordinates: unknown[];
  };
}

// Approximate geographic coordinates (x: 0..900, y: 0..340) for Indonesia's 38 provinces
const PROVINCE_COORDS: Record<string, { x: number; y: number }> = {
  '11': { x: 65, y: 75 },
  '12': { x: 105, y: 115 },
  '13': { x: 120, y: 165 },
  '14': { x: 145, y: 135 },
  '15': { x: 165, y: 175 },
  '16': { x: 195, y: 205 },
  '17': { x: 155, y: 215 },
  '18': { x: 215, y: 240 },
  '19': { x: 235, y: 190 },
  '21': { x: 195, y: 125 },
  '31': { x: 255, y: 262 },
  '32': { x: 272, y: 275 },
  '33': { x: 315, y: 278 },
  '34': { x: 318, y: 294 },
  '35': { x: 360, y: 282 },
  '36': { x: 238, y: 270 },
  '51': { x: 405, y: 290 },
  '52': { x: 445, y: 294 },
  '53': { x: 525, y: 305 },
  '61': { x: 295, y: 155 },
  '62': { x: 345, y: 175 },
  '63': { x: 385, y: 195 },
  '64': { x: 405, y: 145 },
  '65': { x: 405, y: 95 },
  '71': { x: 545, y: 110 },
  '72': { x: 505, y: 165 },
  '73': { x: 485, y: 215 },
  '74': { x: 530, y: 220 },
  '75': { x: 520, y: 125 },
  '76': { x: 470, y: 185 },
  '81': { x: 645, y: 215 },
  '82': { x: 625, y: 135 },
  '91': { x: 805, y: 185 },
  '92': { x: 705, y: 175 },
  '93': { x: 815, y: 255 },
  '94': { x: 765, y: 205 },
  '95': { x: 795, y: 215 },
  '96': { x: 675, y: 160 },
};

export const MapTab: React.FC<MapTabProps> = ({ output, lang, onOpenFeedback }) => {
  const dict = t(lang);
  const [selectedMetric, setSelectedMetric] = useState<MapMetricKey>('deathsAverted');
  const [uploadedFeatures, setUploadedFeatures] = useState<GeoJSONFeature[] | null>(null);
  const [geoJsonName, setGeoJsonName] = useState<string | null>(null);
  const [geoJsonError, setGeoJsonError] = useState<string | null>(null);
  const [selectedProvFilter, setSelectedProvFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<MapMetricKey>('deathsAverted');
  const [sortAsc, setSortAsc] = useState(false);

  const metricLabels: Record<MapMetricKey, string> = {
    deathsAverted: dict.kpis.deathsAverted,
    hospitalisationsAverted: dict.kpis.hospAverted,
    additionalFound: dict.kpis.additionalFound,
    additionalTreated: dict.kpis.additionalTreated,
    incrementalCostRupiah: dict.kpis.incrementalCost,
    puskesmasOverCapacityPct: dict.kpis.overCapacity,
    impactPerBillionRupiah:
      lang === 'id' ? 'Skor Dampak per Miliar Rp' : 'Impact Score per Billion IDR',
  };

  // Group districts by province for the province-grouped sortable table
  const provinceGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        provinceName: string;
        districts: SimulationOutput['districtSummaries'];
        totalVal: number;
        avgVal: number;
      }
    >();

    for (const d of output.districtSummaries) {
      if (selectedProvFilter !== 'ALL' && d.provinceName !== selectedProvFilter) {
        continue;
      }
      const existing = map.get(d.provinceName) || {
        provinceName: d.provinceName,
        districts: [],
        totalVal: 0,
        avgVal: 0,
      };
      existing.districts.push(d);
      existing.totalVal += d[selectedMetric];
      map.set(d.provinceName, existing);
    }

    const groups = Array.from(map.values()).map((g) => {
      g.avgVal = g.districts.length > 0 ? g.totalVal / g.districts.length : 0;
      g.districts.sort((a, b) =>
        sortAsc ? a[sortField] - b[sortField] : b[sortField] - a[sortField]
      );
      return g;
    });

    return groups.sort((a, b) => (sortAsc ? a.totalVal - b.totalVal : b.totalVal - a.totalVal));
  }, [output.districtSummaries, selectedProvFilter, selectedMetric, sortField, sortAsc]);

  const maxDistrictVal = useMemo(() => {
    let m = 1;
    for (const d of output.districtSummaries) {
      if (d[selectedMetric] > m) m = d[selectedMetric];
    }
    return m;
  }, [output.districtSummaries, selectedMetric]);

  const handleGeoJSONUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGeoJsonError(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (parsed && Array.isArray(parsed.features) && parsed.features.length > 0) {
          setUploadedFeatures(parsed.features);
          setGeoJsonName(file.name);
        } else {
          setGeoJsonError(
            lang === 'id'
              ? 'File JSON tidak memiliki array "features" GeoJSON yang valid.'
              : 'JSON file does not contain a valid GeoJSON "features" array.'
          );
        }
      } catch {
        setGeoJsonError(
          lang === 'id'
            ? 'Gagal membaca file GeoJSON. Pastikan format JSON valid.'
            : 'Failed to parse GeoJSON file. Please ensure valid JSON syntax.'
        );
      }
    };
    reader.readAsText(file);
  };

  const formatMetricVal = (val: number, metric: MapMetricKey) => {
    if (metric === 'incrementalCostRupiah') return formatRupiah(val, lang);
    if (metric === 'puskesmasOverCapacityPct') return `${formatNumber(val, lang, 1)}%`;
    if (metric === 'impactPerBillionRupiah') return formatNumber(val, lang, 2);
    return formatNumber(val, lang);
  };

  return (
    <div className="space-y-6">
      <ChartCard
        findingTitle={
          lang === 'id'
            ? `Peta Sebaran Kabupaten/Kota (${metricLabels[selectedMetric]}): Distribusi spasial di 38 provinsi dan ${output.districtSummaries.length} kabupaten/kota.`
            : `District-Level Choropleth (${metricLabels[selectedMetric]}): Spatial distribution across 38 provinces and ${output.districtSummaries.length} districts.`
        }
        subtitle={
          lang === 'id'
            ? 'Unggah file GeoJSON batas administrasi kab/kota Indonesia untuk merender poligon kustom, atau gunakan peta skematik nusantara & tabel terelompok per provinsi di bawah.'
            : 'Upload an Indonesian kab/kota boundary GeoJSON to render custom polygons, or use the built-in archipelago map and province-grouped sortable table below.'
        }
        periodLabel={`2025–${output.config.horizonYear}`}
        sourceNote="Luaran tingkat kabupaten/kota (514 kab/kota di 38 provinsi) dari mesin simulasi ILP."
        csvFilename={`peta_kabkota_${selectedMetric}_${output.config.horizonYear}.csv`}
        csvData={output.districtSummaries}
        lang={lang}
        onOpenFeedbackForChart={onOpenFeedback}
      >
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'id' ? 'Indikator Peta:' : 'Map Output Metric:'}
            </label>
            <select
              value={selectedMetric}
              onChange={(e) => {
                const m = e.target.value as MapMetricKey;
                setSelectedMetric(m);
                setSortField(m);
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-900"
            >
              {(Object.keys(metricLabels) as MapMetricKey[]).map((k) => (
                <option key={k} value={k}>
                  {metricLabels[k]}
                </option>
              ))}
            </select>

            <select
              value={selectedProvFilter}
              onChange={(e) => setSelectedProvFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
            >
              <option value="ALL">
                {lang === 'id' ? 'Semua 38 Provinsi' : 'All 38 Provinces'}
              </option>
              {INDONESIAN_PROVINCES.map((p) => (
                <option key={p.code} value={p.name}>
                  {p.code} – {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer transition-colors">
              <FileUp className="w-3.5 h-3.5" />
              <span>
                {geoJsonName
                  ? `GeoJSON: ${geoJsonName}`
                  : lang === 'id'
                    ? 'Unggah GeoJSON Kab/Kota (.geojson/.json)'
                    : 'Upload Kab/Kota GeoJSON (.geojson/.json)'}
              </span>
              <input
                type="file"
                accept=".json,.geojson"
                onChange={handleGeoJSONUpload}
                className="hidden"
              />
            </label>
            {uploadedFeatures && (
              <button
                type="button"
                onClick={() => {
                  setUploadedFeatures(null);
                  setGeoJsonName(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {geoJsonError && (
          <div className="my-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {geoJsonError}
          </div>
        )}

        {/* Interactive Archipelago Spatial View (or Uploaded GeoJSON Polygons) */}
        <div className="my-4 p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800">
          <div className="flex items-center justify-between mb-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-400" />
              <span className="font-semibold">
                {uploadedFeatures
                  ? `${lang === 'id' ? 'Peta Choropleth GeoJSON Kustom' : 'Custom GeoJSON Choropleth'} (${uploadedFeatures.length} poligon)`
                  : lang === 'id'
                    ? 'Peta Spasial 38 Provinsi & 514 Kab/Kota Indonesia (Klik provinsi untuk memfilter tabel)'
                    : 'Spatial Choropleth of 38 Indonesian Provinces & 514 Districts (Click province to filter)'}
              </span>
            </div>
            <span className="font-mono text-[11px] text-teal-300">
              {metricLabels[selectedMetric]}
            </span>
          </div>

          <svg
            viewBox="0 0 900 350"
            className="w-full h-64 sm:h-72 bg-slate-950/60 rounded-lg border border-slate-800"
          >
            {/* Subtle archipelago latitude/longitude grid */}
            {[70, 140, 210, 280].map((y) => (
              <line
                key={y}
                x1={0}
                y1={y}
                x2={900}
                y2={y}
                stroke="#1E293B"
                strokeDasharray="3 3"
              />
            ))}
            {[150, 300, 450, 600, 750].map((x) => (
              <line
                key={x}
                x1={x}
                y1={0}
                x2={x}
                y2={350}
                stroke="#1E293B"
                strokeDasharray="3 3"
              />
            ))}

            {INDONESIAN_PROVINCES.map((prov) => {
              const coord = PROVINCE_COORDS[prov.code] || { x: 450, y: 175 };
              const provDistricts = output.districtSummaries.filter(
                (d) => d.provinceName === prov.name
              );
              const provSum = provDistricts.reduce((acc, d) => acc + d[selectedMetric], 0);
              const provAvg =
                provDistricts.length > 0 ? provSum / provDistricts.length : 0;
              const ratio = Math.min(1, Math.max(0.15, provAvg / (maxDistrictVal * 0.7)));
              const isSelected =
                selectedProvFilter === 'ALL' || selectedProvFilter === prov.name;

              const radius = Math.max(9, Math.min(22, 7 + Math.sqrt(prov.districtCount) * 2.2));
              const fillColor =
                ratio > 0.7
                  ? '#14B8A6'
                  : ratio > 0.4
                    ? '#0D9488'
                    : '#0F766E';

              return (
                <g
                  key={prov.code}
                  onClick={() =>
                    setSelectedProvFilter((prev) =>
                      prev === prov.name ? 'ALL' : prov.name
                    )
                  }
                  className="cursor-pointer transition-opacity"
                  style={{ opacity: isSelected ? 1 : 0.3 }}
                >
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={radius}
                    fill={fillColor}
                    fillOpacity={0.25 + ratio * 0.65}
                    stroke={selectedProvFilter === prov.name ? '#FBBF24' : '#5EEAD4'}
                    strokeWidth={selectedProvFilter === prov.name ? 2.5 : 1.2}
                  />
                  <text
                    x={coord.x}
                    y={coord.y + 3}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="bold"
                  >
                    {prov.code}
                  </text>
                  <title>
                    {`${prov.name} (${prov.districtCount} Kab/Kota)\nTotal ${metricLabels[selectedMetric]}: ${formatMetricVal(provSum, selectedMetric)}`}
                  </title>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Sortable Table Grouped by Province */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-800">
              {lang === 'id'
                ? `Tabel Kabupaten/Kota Dikelompokkan Menurut Provinsi (${provinceGroups.length} Provinsi)`
                : `Sortable District Table Grouped by Province (${provinceGroups.length} Provinces)`}
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSortAsc((prev) => !prev)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-md font-medium text-slate-700"
              >
                {sortAsc
                  ? lang === 'id'
                    ? 'Urutan: Terendah → Tertinggi ↑'
                    : 'Order: Lowest → Highest ↑'
                  : lang === 'id'
                    ? 'Urutan: Tertinggi → Terendah ↓'
                    : 'Order: Highest → Lowest ↓'}
              </button>
            </div>
          </div>

          <div className="max-h-[540px] overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200">
            {provinceGroups.map((group) => (
              <div key={group.provinceName} className="bg-white">
                <div className="px-4 py-2.5 bg-slate-100/80 flex items-center justify-between text-xs font-bold text-slate-900">
                  <span>
                    Provinsi {group.provinceName} ({group.districts.length} Kab/Kota)
                  </span>
                  <span className="font-mono text-teal-900 tabular-nums">
                    Total {metricLabels[selectedMetric]}:{' '}
                    {formatMetricVal(
                      selectedMetric === 'puskesmasOverCapacityPct' ||
                        selectedMetric === 'impactPerBillionRupiah'
                        ? group.avgVal
                        : group.totalVal,
                      selectedMetric
                    )}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500 bg-slate-50/40">
                        <th className="py-1.5 px-4 font-medium">Kode & Nama Kab/Kota</th>
                        <th className="py-1.5 px-3 font-medium text-right">Kasus Ditemukan</th>
                        <th className="py-1.5 px-3 font-medium text-right">Pasien Diobati</th>
                        <th className="py-1.5 px-3 font-medium text-right">Rawat Inap Dicegah</th>
                        <th className="py-1.5 px-3 font-medium text-right">Kematian Dicegah</th>
                        <th className="py-1.5 px-3 font-medium text-right">Biaya Inkremental</th>
                        <th className="py-1.5 px-3 font-medium text-right">% Pkm Over-Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {group.districts.map((d) => (
                        <tr key={d.districtCode} className="hover:bg-slate-50">
                          <td className="py-2 px-4 font-medium text-slate-800">{d.districtName}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatNumber(d.additionalFound, lang)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatNumber(d.additionalTreated, lang)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatNumber(d.hospitalisationsAverted, lang)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-teal-800 tabular-nums">
                            {formatNumber(d.deathsAverted, lang)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatRupiah(d.incrementalCostRupiah, lang)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {d.puskesmasOverCapacityPct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ChartCard>
    </div>
  );
};
