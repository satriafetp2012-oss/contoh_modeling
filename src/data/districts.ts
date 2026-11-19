import { DistrictBaseline } from '../model/types';

// Exact 38 Provinces of Indonesia with district (kabupaten/kota) counts summing to 514
export const INDONESIAN_PROVINCES: {
  code: string;
  name: string;
  districtCount: number;
  region: 'Sumatera' | 'Jawa-Bali' | 'Kalimantan' | 'Sulawesi' | 'Nusa Tenggara' | 'Maluku-Papua';
  avgPopPerDistrict: number;
  baselineMaturity: number; // 0.35 to 0.78
}[] = [
  { code: '11', name: 'Aceh', districtCount: 23, region: 'Sumatera', avgPopPerDistrict: 240_000, baselineMaturity: 0.52 },
  { code: '12', name: 'Sumatera Utara', districtCount: 33, region: 'Sumatera', avgPopPerDistrict: 465_000, baselineMaturity: 0.55 },
  { code: '13', name: 'Sumatera Barat', districtCount: 19, region: 'Sumatera', avgPopPerDistrict: 300_000, baselineMaturity: 0.60 },
  { code: '14', name: 'Riau', districtCount: 12, region: 'Sumatera', avgPopPerDistrict: 560_000, baselineMaturity: 0.56 },
  { code: '15', name: 'Jambi', districtCount: 11, region: 'Sumatera', avgPopPerDistrict: 335_000, baselineMaturity: 0.54 },
  { code: '16', name: 'Sumatera Selatan', districtCount: 17, region: 'Sumatera', avgPopPerDistrict: 515_000, baselineMaturity: 0.55 },
  { code: '17', name: 'Bengkulu', districtCount: 10, region: 'Sumatera', avgPopPerDistrict: 210_000, baselineMaturity: 0.51 },
  { code: '18', name: 'Lampung', districtCount: 15, region: 'Sumatera', avgPopPerDistrict: 615_000, baselineMaturity: 0.57 },
  { code: '19', name: 'Kepulauan Bangka Belitung', districtCount: 7, region: 'Sumatera', avgPopPerDistrict: 218_000, baselineMaturity: 0.61 },
  { code: '21', name: 'Kepulauan Riau', districtCount: 7, region: 'Sumatera', avgPopPerDistrict: 310_000, baselineMaturity: 0.62 },
  { code: '31', name: 'DKI Jakarta', districtCount: 6, region: 'Jawa-Bali', avgPopPerDistrict: 1_780_000, baselineMaturity: 0.78 },
  { code: '32', name: 'Jawa Barat', districtCount: 27, region: 'Jawa-Bali', avgPopPerDistrict: 1_850_000, baselineMaturity: 0.68 },
  { code: '33', name: 'Jawa Tengah', districtCount: 35, region: 'Jawa-Bali', avgPopPerDistrict: 1_070_000, baselineMaturity: 0.72 },
  { code: '34', name: 'DI Yogyakarta', districtCount: 5, region: 'Jawa-Bali', avgPopPerDistrict: 750_000, baselineMaturity: 0.77 },
  { code: '35', name: 'Jawa Timur', districtCount: 38, region: 'Jawa-Bali', avgPopPerDistrict: 1_090_000, baselineMaturity: 0.71 },
  { code: '36', name: 'Banten', districtCount: 8, region: 'Jawa-Bali', avgPopPerDistrict: 1_540_000, baselineMaturity: 0.64 },
  { code: '51', name: 'Bali', districtCount: 9, region: 'Jawa-Bali', avgPopPerDistrict: 490_000, baselineMaturity: 0.75 },
  { code: '52', name: 'Nusa Tenggara Barat', districtCount: 10, region: 'Nusa Tenggara', avgPopPerDistrict: 555_000, baselineMaturity: 0.58 },
  { code: '53', name: 'Nusa Tenggara Timur', districtCount: 22, region: 'Nusa Tenggara', avgPopPerDistrict: 255_000, baselineMaturity: 0.45 },
  { code: '61', name: 'Kalimantan Barat', districtCount: 14, region: 'Kalimantan', avgPopPerDistrict: 395_000, baselineMaturity: 0.52 },
  { code: '62', name: 'Kalimantan Tengah', districtCount: 14, region: 'Kalimantan', avgPopPerDistrict: 198_000, baselineMaturity: 0.53 },
  { code: '63', name: 'Kalimantan Selatan', districtCount: 13, region: 'Kalimantan', avgPopPerDistrict: 325_000, baselineMaturity: 0.59 },
  { code: '64', name: 'Kalimantan Timur', districtCount: 10, region: 'Kalimantan', avgPopPerDistrict: 395_000, baselineMaturity: 0.65 },
  { code: '65', name: 'Kalimantan Utara', districtCount: 5, region: 'Kalimantan', avgPopPerDistrict: 148_000, baselineMaturity: 0.54 },
  { code: '71', name: 'Sulawesi Utara', districtCount: 15, region: 'Sulawesi', avgPopPerDistrict: 178_000, baselineMaturity: 0.61 },
  { code: '72', name: 'Sulawesi Tengah', districtCount: 13, region: 'Sulawesi', avgPopPerDistrict: 240_000, baselineMaturity: 0.51 },
  { code: '73', name: 'Sulawesi Selatan', districtCount: 24, region: 'Sulawesi', avgPopPerDistrict: 390_000, baselineMaturity: 0.63 },
  { code: '74', name: 'Sulawesi Tenggara', districtCount: 17, region: 'Sulawesi', avgPopPerDistrict: 162_000, baselineMaturity: 0.52 },
  { code: '75', name: 'Gorontalo', districtCount: 6, region: 'Sulawesi', avgPopPerDistrict: 202_000, baselineMaturity: 0.57 },
  { code: '76', name: 'Sulawesi Barat', districtCount: 6, region: 'Sulawesi', avgPopPerDistrict: 245_000, baselineMaturity: 0.48 },
  { code: '81', name: 'Maluku', districtCount: 11, region: 'Maluku-Papua', avgPopPerDistrict: 175_000, baselineMaturity: 0.44 },
  { code: '82', name: 'Maluku Utara', districtCount: 10, region: 'Maluku-Papua', avgPopPerDistrict: 135_000, baselineMaturity: 0.45 },
  { code: '91', name: 'Papua', districtCount: 9, region: 'Maluku-Papua', avgPopPerDistrict: 120_000, baselineMaturity: 0.41 },
  { code: '92', name: 'Papua Barat', districtCount: 7, region: 'Maluku-Papua', avgPopPerDistrict: 85_000, baselineMaturity: 0.42 },
  { code: '93', name: 'Papua Selatan', districtCount: 4, region: 'Maluku-Papua', avgPopPerDistrict: 135_000, baselineMaturity: 0.38 },
  { code: '94', name: 'Papua Tengah', districtCount: 8, region: 'Maluku-Papua', avgPopPerDistrict: 175_000, baselineMaturity: 0.37 },
  { code: '95', name: 'Papua Pegunungan', districtCount: 8, region: 'Maluku-Papua', avgPopPerDistrict: 180_000, baselineMaturity: 0.35 },
  { code: '96', name: 'Papua Barat Daya', districtCount: 6, region: 'Maluku-Papua', avgPopPerDistrict: 105_000, baselineMaturity: 0.43 },
];

// Deterministic PRNG so synthetic 514 districts are stable and reproducible
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Well-known real Indonesian kab/kota sample names for the first few districts of major provinces,
// falling back to "Kab/Kota XXX (ProvinceCode)" as requested in Prompt 1.
const KNOWN_DISTRICT_NAMES: Record<string, string[]> = {
  '11': ['Kab. Aceh Besar', 'Kota Banda Aceh', 'Kab. Pidie', 'Kab. Bireuen', 'Kab. Aceh Utara'],
  '12': ['Kota Medan', 'Kab. Deli Serdang', 'Kab. Langkat', 'Kab. Simalungun', 'Kota Binjai'],
  '13': ['Kota Padang', 'Kab. Agam', 'Kab. Lima Puluh Kota', 'Kota Bukittinggi'],
  '31': ['Kab. Adm. Kep. Seribu', 'Kota Adm. Jakarta Pusat', 'Kota Adm. Jakarta Utara', 'Kota Adm. Jakarta Barat', 'Kota Adm. Jakarta Selatan', 'Kota Adm. Jakarta Timur'],
  '32': ['Kab. Bogor', 'Kab. Sukabumi', 'Kab. Cianjur', 'Kab. Bandung', 'Kab. Garut', 'Kota Bandung', 'Kota Bekasi', 'Kota Depok'],
  '33': ['Kab. Cilacap', 'Kab. Banyumas', 'Kab. Kebumen', 'Kab. Magelang', 'Kab. Klaten', 'Kota Semarang', 'Kota Surakarta'],
  '34': ['Kab. Kulon Progo', 'Kab. Bantul', 'Kab. Gunungkidul', 'Kab. Sleman', 'Kota Yogyakarta'],
  '35': ['Kab. Pacitan', 'Kab. Ponorogo', 'Kab. Malang', 'Kab. Jember', 'Kab. Banyuwangi', 'Kota Surabaya', 'Kota Malang'],
  '36': ['Kab. Pandeglang', 'Kab. Lebak', 'Kab. Tangerang', 'Kab. Serang', 'Kota Tangerang', 'Kota Serang', 'Kota Cilegon', 'Kota Tangerang Selatan'],
  '51': ['Kab. Jembrana', 'Kab. Tabanan', 'Kab. Badung', 'Kab. Gianyar', 'Kab. Klungkung', 'Kab. Bangli', 'Kab. Karangasem', 'Kab. Buleleng', 'Kota Denpasar'],
  '52': ['Kab. Lombok Barat', 'Kab. Lombok Tengah', 'Kab. Lombok Timur', 'Kab. Sumbawa', 'Kota Mataram'],
  '53': ['Kab. Kupang', 'Kab. Timor Tengah Selatan', 'Kab. Manggarai', 'Kota Kupang'],
  '73': ['Kab. Gowa', 'Kab. Bone', 'Kab. Maros', 'Kota Makassar', 'Kota Parepare'],
};

export function generateSynthetic514Districts(): DistrictBaseline[] {
  const rng = seededRandom(20261118);
  const districts: DistrictBaseline[] = [];
  let globalIdx = 1;

  for (const prov of INDONESIAN_PROVINCES) {
    const knownNames = KNOWN_DISTRICT_NAMES[prov.code] || [];
    for (let i = 0; i < prov.districtCount; i++) {
      const codeNum = i + 1;
      const districtCode = `${prov.code}${String(codeNum).padStart(2, '0')}`;
      const globalStr = String(globalIdx).padStart(3, '0');
      const name =
        i < knownNames.length
          ? `${knownNames[i]} (${districtCode})`
          : `Kab/Kota ${globalStr} – ${prov.name} (${districtCode})`;

      // Population with realistic variation
      const popFactor = 0.45 + rng() * 1.15;
      const population = Math.round((prov.avgPopPerDistrict * popFactor) / 1000) * 1000;
      const puskesmasCount = Math.max(4, Math.round(population / 32_000 + (rng() - 0.5) * 4));
      const pustuCount = Math.max(8, Math.round(puskesmasCount * (2.6 + rng() * 1.4)));
      const posyanduCount = Math.max(30, Math.round(population / 950));

      // District maturity variation around province baseline
      const m = clamp(prov.baselineMaturity + (rng() - 0.5) * 0.28, 0.22, 0.88);

      // 2025 Baseline attributes (ILP as currently implemented in 2025)
      const attributes2025 = {
        activeKaderPerHH: clamp(m * 0.72 + (rng() - 0.5) * 0.16, 0.18, 0.85),
        kaderTrainedPct: clamp(m * 0.48 + (rng() - 0.5) * 0.18, 0.10, 0.76),
        posyanduSessionsHeld: clamp(m * 0.76 + (rng() - 0.5) * 0.15, 0.25, 0.92),
        pustuStaffedPct: clamp(m * 0.62 + (rng() - 0.5) * 0.20, 0.15, 0.88),
        stockAvailabilityPct: clamp(m * 0.74 + (rng() - 0.5) * 0.16, 0.28, 0.92),
        digitalToolUsePct: clamp(m * 0.44 + (rng() - 0.5) * 0.20, 0.08, 0.78),
        referralTrackingPct: clamp(m * 0.46 + (rng() - 0.5) * 0.16, 0.12, 0.76),
        supervisionFreqPerYear: clamp(m * 0.54 + (rng() - 0.5) * 0.18, 0.14, 0.82),
        healthWorkersRatio: clamp(m * 0.78 + (rng() - 0.5) * 0.16, 0.32, 0.94),
      };

      // Previous vertical programme attributes (lower integration, lower all-age posyandu & digital)
      const verticalAttributes = {
        activeKaderPerHH: clamp(attributes2025.activeKaderPerHH * 0.78, 0.12, 0.75),
        kaderTrainedPct: clamp(attributes2025.kaderTrainedPct * 0.55, 0.05, 0.55),
        posyanduSessionsHeld: clamp(attributes2025.posyanduSessionsHeld * 0.68, 0.18, 0.75),
        pustuStaffedPct: clamp(attributes2025.pustuStaffedPct * 0.72, 0.10, 0.72),
        stockAvailabilityPct: clamp(attributes2025.stockAvailabilityPct * 0.84, 0.22, 0.82),
        digitalToolUsePct: clamp(attributes2025.digitalToolUsePct * 0.45, 0.04, 0.50),
        referralTrackingPct: clamp(attributes2025.referralTrackingPct * 0.58, 0.08, 0.58),
        supervisionFreqPerYear: clamp(attributes2025.supervisionFreqPerYear * 0.70, 0.10, 0.68),
        healthWorkersRatio: clamp(attributes2025.healthWorkersRatio * 0.92, 0.28, 0.90),
      };

      // Baseline step probabilities p0 per health area
      const baselineStepProbs = {
        TB: {
          screened: clamp(0.28 + m * 0.22 + (rng() - 0.5) * 0.06, 0.16, 0.58),
          positiveCheck: clamp(0.065 + (1 - m) * 0.025, 0.045, 0.11),
          referred: clamp(0.68 + m * 0.18, 0.50, 0.90),
          referralCompleted: clamp(0.52 + m * 0.24, 0.35, 0.82),
          diagnosed: clamp(0.64 + m * 0.20, 0.45, 0.88),
          treated: clamp(0.78 + m * 0.14, 0.62, 0.94),
          completedControlled: clamp(0.74 + m * 0.16, 0.58, 0.92),
        },
        HTDM: {
          screened: clamp(0.32 + m * 0.25 + (rng() - 0.5) * 0.08, 0.18, 0.64),
          positiveCheck: clamp(0.24 + m * 0.05, 0.18, 0.34),
          referred: clamp(0.62 + m * 0.20, 0.44, 0.86),
          referralCompleted: clamp(0.46 + m * 0.25, 0.28, 0.78),
          diagnosed: clamp(0.68 + m * 0.18, 0.48, 0.88),
          treated: clamp(0.58 + m * 0.22, 0.38, 0.84),
          completedControlled: clamp(0.34 + m * 0.26, 0.18, 0.66),
        },
        KIA: {
          screened: clamp(0.64 + m * 0.24 + (rng() - 0.5) * 0.06, 0.42, 0.92),
          positiveCheck: clamp(0.18 + (1 - m) * 0.06, 0.12, 0.28),
          referred: clamp(0.74 + m * 0.16, 0.55, 0.93),
          referralCompleted: clamp(0.64 + m * 0.22, 0.42, 0.88),
          diagnosed: clamp(0.76 + m * 0.16, 0.58, 0.93),
          treated: clamp(0.78 + m * 0.15, 0.60, 0.94),
          completedControlled: clamp(0.72 + m * 0.18, 0.52, 0.92),
        },
      };

      const staffCounts = {
        kader: posyanduCount * 5,
        bidan: Math.round(puskesmasCount * (14 + m * 8) + pustuCount * 0.85),
        perawat: Math.round(puskesmasCount * (12 + m * 7) + pustuCount * 0.75),
        dokter: Math.round(puskesmasCount * (2.2 + m * 1.8)),
        analis_lab: Math.round(puskesmasCount * (1.3 + m * 1.1)),
      };

      const baselineStaffUtilization = {
        kader: clamp(0.48 + (1 - m) * 0.18 + (rng() - 0.5) * 0.10, 0.35, 0.78),
        bidan: clamp(0.68 + (1 - m) * 0.16 + (rng() - 0.5) * 0.12, 0.52, 0.91),
        perawat: clamp(0.65 + (1 - m) * 0.16 + (rng() - 0.5) * 0.12, 0.50, 0.89),
        dokter: clamp(0.72 + (1 - m) * 0.15 + (rng() - 0.5) * 0.10, 0.56, 0.93),
        analis_lab: clamp(0.64 + (1 - m) * 0.18 + (rng() - 0.5) * 0.12, 0.48, 0.90),
      };

      // Default BOK 2025 budget per district (~Rp 480M per puskesmas + operational allocation)
      const bok2025Rupiah = Math.round((puskesmasCount * 460_000_000 + pustuCount * 55_000_000) / 10_000_000) * 10_000_000;

      districts.push({
        id: districtCode,
        code: districtCode,
        name,
        provinceCode: prov.code,
        provinceName: prov.name,
        population,
        puskesmasCount,
        pustuCount,
        posyanduCount,
        bok2025Rupiah,
        lifeStageShares: {
          ibu_hamil: 0.032,
          anak_dini: 0.108,
          remaja: 0.175,
          dewasa: 0.565,
          lansia: 0.120,
        },
        attributes2025,
        verticalAttributes,
        baselineStepProbs,
        staffCounts,
        baselineStaffUtilization,
        source: 'synthetic',
      });

      globalIdx++;
    }
  }

  return districts;
}

export const SYNTHETIC_DISTRICTS: DistrictBaseline[] = generateSynthetic514Districts();
