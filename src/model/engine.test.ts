import { SYNTHETIC_DISTRICTS } from '../data/districts';
import {
  adjustProbabilityWithOdds,
  computeBreakevenYear,
  computeGreedyFundingOrder,
  runSimulation,
} from './engine';
import { ScenarioConfig } from './types';

export interface UnitTestResult {
  id: string;
  nameId: string;
  nameEn: string;
  passed: boolean;
  details: string;
}

/**
 * Automated unit test suite for /src/model verifying all mathematical invariants required by Prompt 5:
 * 1. Odds adjustment stays strictly within 0–1 across extreme inputs.
 * 2. Breakeven year logic accurately detects breakeven or returns null ("belum tercapai sampai 2035").
 * 3. Greedy funding order strictly prioritizes highest impact-per-rupiah within budget constraint.
 * 4. Staff capacity cap invariant: results with staff limits are NEVER better than results without staff limits.
 * 5. Visit-counted-once invariant: integrated unique visits are never counted more than once in caseload or time.
 */
export function runModelUnitTests(): UnitTestResult[] {
  const results: UnitTestResult[] = [];

  // Test 1: Odds adjustment stays within 0..1
  {
    const pExtremeHigh = adjustProbabilityWithOdds(
      0.95,
      [
        { orValue: 4.5, deltaAttribute: 0.9 },
        { orValue: 3.2, deltaAttribute: 0.8 },
      ],
      1.0
    );
    const pExtremeLow = adjustProbabilityWithOdds(
      0.05,
      [{ orValue: 0.2, deltaAttribute: 0.9 }],
      0.5
    );
    const pZeroReq = adjustProbabilityWithOdds(
      0.5,
      [{ orValue: 2.0, deltaAttribute: 0.5 }],
      0.0
    );

    const passed =
      pExtremeHigh > 0 &&
      pExtremeHigh <= 1 &&
      pExtremeLow >= 0 &&
      pExtremeLow < 1 &&
      pZeroReq === 0;

    results.push({
      id: 'test_odds_bounds',
      nameId: '1. Penyesuaian Skala Odds Tetap di Antara 0 dan 1',
      nameEn: '1. Odds Scale Probability Adjustment Stays Strictly Within [0, 1]',
      passed,
      details: `pHigh=${pExtremeHigh.toFixed(5)}, pLow=${pExtremeLow.toFixed(5)}, pZeroRequired=${pZeroReq.toFixed(2)}`,
    });
  }

  // Test 2: Breakeven year logic
  {
    const reachedSeries = [
      { year: 2025, cumulativeCost: 100, cumulativeSavings: 40 },
      { year: 2026, cumulativeCost: 180, cumulativeSavings: 120 },
      { year: 2027, cumulativeCost: 250, cumulativeSavings: 260 },
      { year: 2028, cumulativeCost: 310, cumulativeSavings: 420 },
    ];
    const unreachedSeries = [
      { year: 2025, cumulativeCost: 100, cumulativeSavings: 20 },
      { year: 2030, cumulativeCost: 500, cumulativeSavings: 240 },
      { year: 2035, cumulativeCost: 950, cumulativeSavings: 680 },
    ];

    const yrReached = computeBreakevenYear(reachedSeries);
    const yrUnreached = computeBreakevenYear(unreachedSeries);
    const passed = yrReached === 2027 && yrUnreached === null;

    results.push({
      id: 'test_breakeven',
      nameId: '2. Logika Tahun Titik Impas (Breakeven & Belum Tercapai s.d. 2035)',
      nameEn: '2. Breakeven Year Detection & Null Fallback When Unreached by 2035',
      passed,
      details: `Reached=${yrReached} (expected 2027), Unreached=${yrUnreached === null ? 'null ("belum tercapai sampai 2035")' : yrUnreached}`,
    });
  }

  // Test 3: Greedy funding order
  {
    const candidates = [
      { componentId: 'C1' as const, costRupiah: 2_000_000_000, impactUnits: 200 }, // ratio 100 / B
      { componentId: 'C3' as const, costRupiah: 600_000_000, impactUnits: 120 },   // ratio 200 / B (highest)
      { componentId: 'C4' as const, costRupiah: 500_000_000, impactUnits: 75 },    // ratio 150 / B (2nd)
      { componentId: 'C6' as const, costRupiah: 2_500_000_000, impactUnits: 125 }, // ratio 50 / B
    ];
    const budget = 1_500_000_000;
    const greedy = computeGreedyFundingOrder(candidates, budget);
    const passed =
      greedy.fundedIds.length === 2 &&
      greedy.fundedIds[0] === 'C3' &&
      greedy.fundedIds[1] === 'C4' &&
      greedy.steps[1].cumulativeCostRupiah === 1_100_000_000;

    results.push({
      id: 'test_greedy_order',
      nameId: '3. Urutan Pendanaan Greedy Memilih Dampak/Rupiah Tertinggi Sesuai Pagu BOK',
      nameEn: '3. Greedy Funding Order Selects Highest Impact-per-Rupiah Within Budget',
      passed,
      details: `Urutan didanai: [${greedy.fundedIds.join(' → ')}], Total Biaya: Rp ${(greedy.steps[1]?.cumulativeCostRupiah / 1e9).toFixed(2)} Miliar ≤ Pagu Rp 1,50 Miliar`,
    });
  }

  // Test 4: Capacity cap invariant (results with staff limits <= results without staff limits)
  {
    const subDistricts = SYNTHETIC_DISTRICTS.slice(0, 20);
    const baseConfig: ScenarioConfig = {
      id: 'test',
      name: 'Test',
      useCase: 'investment',
      withStaffLimits: false,
      geographyLevel: 'national',
      selectedProvince: 'ALL',
      selectedDistrict: 'ALL',
      comparator: 'current_ilp',
      fidelity: 'high',
      activeComponents: { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
      horizonYear: 2035,
      districtBudgetRupiah: 5_000_000_000,
    };

    const resWithoutLimits = runSimulation(subDistricts, {
      ...baseConfig,
      withStaffLimits: false,
    });
    const resWithLimits = runSimulation(subDistricts, {
      ...baseConfig,
      withStaffLimits: true,
    });

    const deathsWith = resWithLimits.kpis.deathsAverted.median;
    const deathsWithout = resWithoutLimits.kpis.deathsAverted.median;
    const treatedWith = resWithLimits.kpis.additionalTreated.median;
    const treatedWithout = resWithoutLimits.kpis.additionalTreated.median;

    const passed = deathsWith <= deathsWithout && treatedWith <= treatedWithout;

    results.push({
      id: 'test_capacity_cap',
      nameId: '4. Invarian Batas Kapasitas Nakes (Hasil Dengan Batas ≤ Tanpa Batas)',
      nameEn: '4. Staff Capacity Limit Invariant (With Limits Never Exceeds Without Limits)',
      passed,
      details: `Kematian dicegah (Dengan batas=${Math.round(deathsWith)} ≤ Tanpa batas=${Math.round(deathsWithout)}); Diobati (${Math.round(treatedWith)} ≤ ${Math.round(treatedWithout)})`,
    });
  }

  // Test 5: Visit-counted-once rule
  {
    const subDistricts = SYNTHETIC_DISTRICTS.slice(0, 10);
    const baseConfig: ScenarioConfig = {
      id: 'test_visit',
      name: 'Test Visit',
      useCase: 'investment',
      withStaffLimits: false,
      geographyLevel: 'national',
      selectedProvince: 'ALL',
      selectedDistrict: 'ALL',
      comparator: 'vertical',
      fidelity: 'moderate',
      activeComponents: { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
      horizonYear: 2030,
      districtBudgetRupiah: 5_000_000_000,
    };

    const sim = runSimulation(subDistricts, baseConfig);
    const vp = sim.visitCountingProof;
    const passed =
      vp.integratedUniqueVisits < vp.naiveSumAcrossConditions &&
      vp.kaderHoursIntegrated < vp.kaderHoursNaiveSeparate &&
      vp.hoursSavedByIntegration > 0;

    results.push({
      id: 'test_visit_counted_once',
      nameId: '5. Aturan Kunjungan Dihitung Sekali (Satu Kunjungan, Beberapa Kondisi)',
      nameEn: '5. Visit-Counted-Once Rule (Integrated Visits Never Double-Counted in Time/Caseload)',
      passed,
      details: `Kunjungan unik=${vp.integratedUniqueVisits.toLocaleString('id-ID')} < Hitung terpisah=${vp.naiveSumAcrossConditions.toLocaleString('id-ID')}; Hemat=${vp.hoursSavedByIntegration.toLocaleString('id-ID')} jam kader`,
    });
  }

  return results;
}
