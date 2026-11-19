import {
  CHECK_MATRIX,
  ILP_COMPONENTS,
  INITIAL_PARAMETERS,
  LIFE_STAGES,
  PLATFORMS,
} from '../data/parameters';
import {
  AnnualTimePoint,
  AttributeId,
  BudgetItemDetail,
  CadreId,
  CadreWorkloadResult,
  CascadeCounts,
  CascadeStageId,
  ComponentId,
  ComponentPriorityScore,
  DetailedBudgetInputs,
  DetailedComponentPercentages,
  DistrictBaseline,
  DistrictCapacityStatus,
  FidelityPreset,
  HealthAreaId,
  IndividualDiseaseId,
  IndividualDiseaseOutcome,
  LifeStageId,
  ModelParameter,
  PayerId,
  PlatformId,
  QuantileEstimate,
  ScenarioConfig,
  SimulationOutput,
  SubComponentId,
} from './types';

export const ABK_KES_AVAILABLE_HOURS_PER_YEAR = 1250;

export const INDIVIDUAL_DISEASE_COLORS: Record<IndividualDiseaseId, string> = {
  TB: '#D97706',  // Amber 600
  DM: '#7C3AED',  // Violet 600
  HT: '#2563EB',  // Royal Blue 600
  KIA: '#0D9488', // Teal 600
};

export const DEFAULT_PERCENTAGES_BY_FIDELITY: Record<
  'low' | 'moderate' | 'high',
  DetailedComponentPercentages
> = {
  low: {
    posyanduActivePct: 55,
    pustuActivePct: 48,
    kaderActivePct: 52,
    kaderTrainedPct: 40,
    stockAvailabilityPct: 60,
    digitalKaderPwsPct: 38,
    referralSupervisionPct: 45,
    ckgCoveragePct: 35,
    nakesFulfillmentPct: 62,
  },
  moderate: {
    posyanduActivePct: 75,
    pustuActivePct: 68,
    kaderActivePct: 72,
    kaderTrainedPct: 65,
    stockAvailabilityPct: 78,
    digitalKaderPwsPct: 62,
    referralSupervisionPct: 68,
    ckgCoveragePct: 58,
    nakesFulfillmentPct: 78,
  },
  high: {
    posyanduActivePct: 92,
    pustuActivePct: 88,
    kaderActivePct: 90,
    kaderTrainedPct: 86,
    stockAvailabilityPct: 94,
    digitalKaderPwsPct: 85,
    referralSupervisionPct: 88,
    ckgCoveragePct: 82,
    nakesFulfillmentPct: 92,
  },
};

export const DEFAULT_BUDGET_INPUTS: DetailedBudgetInputs = {
  kaderIncentiveMonthlyRupiah: 250_000, // Rp 250.000 / kader / bulan
  bokAllocationPerDistrictRupiah: 6_500_000_000, // Rp 6,5 Miliar / kab-kota / tahun
  danaDesaPerPosyanduAnnualRupiah: 12_000_000, // Rp 12 Juta / posyandu / tahun
  bmhpSupplyCoveragePct: 88, // 88% pemenuhan BMHP e-Katalog
  ckgPerParticipantRupiah: 52_000, // Rp 52.000 / peserta CKG
  trainingAndSupervisionPerDistrictRupiah: 1_140_000_000, // Rp 1,14 Miliar / kab-kota / tahun
};

const ALL_ATTRIBUTES: AttributeId[] = [
  'activeKaderPerHH',
  'kaderTrainedPct',
  'posyanduSessionsHeld',
  'pustuStaffedPct',
  'stockAvailabilityPct',
  'digitalToolUsePct',
  'referralTrackingPct',
  'supervisionFreqPerYear',
  'healthWorkersRatio',
];

const ALL_COMPONENTS: ComponentId[] = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

const CASCADE_STAGES: CascadeStageId[] = [
  'screened',
  'positiveCheck',
  'referred',
  'referralCompleted',
  'diagnosed',
  'treated',
  'completedControlled',
];

export function resolveEffectivePercentages(
  config: ScenarioConfig
): DetailedComponentPercentages {
  if (config.detailedPercentages) {
    return config.detailedPercentages;
  }
  if (
    config.fidelity === 'low' ||
    config.fidelity === 'moderate' ||
    config.fidelity === 'high'
  ) {
    return DEFAULT_PERCENTAGES_BY_FIDELITY[config.fidelity];
  }
  return {
    posyanduActivePct: config.activeComponents.C1 ? 82 : 45,
    pustuActivePct: config.activeComponents.C1 ? 78 : 42,
    kaderActivePct: config.activeComponents.C1 ? 80 : 44,
    kaderTrainedPct: config.activeComponents.C2 ? 78 : 32,
    stockAvailabilityPct: config.activeComponents.C2 ? 86 : 52,
    digitalKaderPwsPct: config.activeComponents.C3 ? 76 : 28,
    referralSupervisionPct: config.activeComponents.C4 ? 80 : 38,
    ckgCoveragePct: config.activeComponents.C5 ? 72 : 15,
    nakesFulfillmentPct: config.activeComponents.C6 ? 86 : 58,
  };
}

export function resolveEffectiveBudgetInputs(
  config: ScenarioConfig
): DetailedBudgetInputs {
  return {
    ...DEFAULT_BUDGET_INPUTS,
    bokAllocationPerDistrictRupiah:
      config.budgetInputs?.bokAllocationPerDistrictRupiah ??
      config.districtBudgetRupiah ??
      DEFAULT_BUDGET_INPUTS.bokAllocationPerDistrictRupiah,
    ...(config.budgetInputs || {}),
  };
}

/**
 * Pure function: Adjust baseline step probability p0 using odds ratios and required attribute availability.
 * Stays strictly between 0 and 1.
 */
export function adjustProbabilityWithOdds(
  p0: number,
  oddsMultipliers: { orValue: number; deltaAttribute: number }[],
  requiredAvailabilityMultiplier = 1.0
): number {
  const safeP0 = Math.max(1e-6, Math.min(1 - 1e-6, p0));
  let odds = safeP0 / (1 - safeP0);

  for (const { orValue, deltaAttribute } of oddsMultipliers) {
    const safeOR = Math.max(0.01, orValue);
    odds *= Math.pow(safeOR, deltaAttribute);
  }

  const rawProb = odds / (1 + odds);
  const clampedRequired = Math.max(0, Math.min(1, requiredAvailabilityMultiplier));
  const finalProb = rawProb * clampedRequired;

  return Math.max(0, Math.min(1, finalProb));
}

/**
 * Compute Low / Moderate / High fidelity thresholds from the bottom, middle, and top third of districts.
 */
export function computeFidelityThresholds(
  districts: DistrictBaseline[]
): Record<'low' | 'moderate' | 'high', Record<AttributeId, number>> {
  const result = {
    low: {} as Record<AttributeId, number>,
    moderate: {} as Record<AttributeId, number>,
    high: {} as Record<AttributeId, number>,
  };

  if (districts.length === 0) {
    for (const attr of ALL_ATTRIBUTES) {
      result.low[attr] = 0.45;
      result.moderate[attr] = 0.65;
      result.high[attr] = 0.85;
    }
    return result;
  }

  for (const attr of ALL_ATTRIBUTES) {
    const sorted = districts
      .map((d) => d.attributes2025[attr])
      .sort((a, b) => a - b);

    const n = sorted.length;
    const third = Math.max(1, Math.floor(n / 3));
    const bottomThird = sorted.slice(0, third);
    const middleThird = sorted.slice(third, third * 2);
    const topThird = sorted.slice(third * 2);

    const medianOf = (arr: number[]) =>
      arr.length === 0 ? 0.5 : arr[Math.floor(arr.length / 2)];

    result.low[attr] = Math.min(0.95, medianOf(bottomThird) + 0.08);
    result.moderate[attr] = Math.min(0.96, medianOf(middleThird) + 0.16);
    result.high[attr] = Math.min(0.98, Math.max(medianOf(topThird) + 0.22, 0.85));
  }

  return result;
}

/**
 * Determine a district's target attributes under a given scenario configuration,
 * incorporating both component toggles and detailed percentage sliders.
 */
export function getDistrictTargetAttributes(
  district: DistrictBaseline,
  fidelity: FidelityPreset,
  activeComponents: Record<ComponentId, boolean>,
  thresholds: Record<'low' | 'moderate' | 'high', Record<AttributeId, number>>,
  detailedPct?: DetailedComponentPercentages
): Record<AttributeId, number> {
  const target: Record<AttributeId, number> = { ...district.attributes2025 };

  if (detailedPct) {
    // Map detailed percentage sliders (0..100%) to target attribute levels (0..0.98)
    // A district already above the target keeps its own baseline value unless scaled down in custom mode
    const pctMap: Record<AttributeId, number> = {
      posyanduSessionsHeld: detailedPct.posyanduActivePct / 100,
      pustuStaffedPct: detailedPct.pustuActivePct / 100,
      activeKaderPerHH: detailedPct.kaderActivePct / 100,
      kaderTrainedPct: detailedPct.kaderTrainedPct / 100,
      stockAvailabilityPct: detailedPct.stockAvailabilityPct / 100,
      digitalToolUsePct: detailedPct.digitalKaderPwsPct / 100,
      referralTrackingPct: detailedPct.referralSupervisionPct / 100,
      supervisionFreqPerYear: detailedPct.referralSupervisionPct / 100,
      healthWorkersRatio: detailedPct.nakesFulfillmentPct / 100,
    };

    for (const attr of ALL_ATTRIBUTES) {
      const sliderVal = Math.max(0.05, Math.min(0.98, pctMap[attr]));
      target[attr] = Math.max(district.attributes2025[attr] * 0.85, sliderVal);
    }
    return target;
  }

  if (fidelity === 'low' || fidelity === 'moderate' || fidelity === 'high') {
    const presetTarget = thresholds[fidelity];
    for (const attr of ALL_ATTRIBUTES) {
      const activeCount = ALL_COMPONENTS.filter((c) => activeComponents[c]).length;
      const scale = activeCount / ALL_COMPONENTS.length;
      const effectiveTarget =
        district.attributes2025[attr] +
        Math.max(0, presetTarget[attr] - district.attributes2025[attr]) * scale;
      target[attr] = Math.max(district.attributes2025[attr], Math.min(0.98, effectiveTarget));
    }
  } else {
    for (const comp of ILP_COMPONENTS) {
      if (!activeComponents[comp.id]) continue;
      for (const sub of comp.subComponents) {
        for (const [attrKey, delta] of Object.entries(sub.attributeEffects)) {
          const attr = attrKey as AttributeId;
          target[attr] = Math.min(0.98, target[attr] + (delta || 0));
        }
      }
    }
  }

  return target;
}

// ============================================================================
// PLACEHOLDER DISEASE OUTPUT FUNCTIONS (Clearly marked TODO per specification)
// ============================================================================

/**
 * TODO: Replace with full dynamic TB transmission model (SITB / WHO calibration).
 */
export function mapTBCascadeToOutcomes(
  incrementalDiagnosed: number,
  incrementalTreated: number,
  incrementalCompleted: number,
  deathMultiplierPerCompleted: number
): { hospitalisationsAverted: number; deathsAverted: number } {
  const hospitalisationsAverted = Math.max(0, incrementalTreated * 0.14 + incrementalCompleted * 0.08);
  const deathsAverted = Math.max(0, incrementalCompleted * deathMultiplierPerCompleted);
  return { hospitalisationsAverted, deathsAverted };
}

/**
 * TODO: Replace with full HT/DM cardiovascular & renal cohort progression model.
 */
export function mapHTDMCascadeToOutcomes(
  incrementalTreated: number,
  incrementalControlled: number,
  hospMultiplierPerControlled: number
): { hospitalisationsAverted: number; deathsAverted: number } {
  const hospitalisationsAverted = Math.max(
    0,
    incrementalControlled * hospMultiplierPerControlled + incrementalTreated * 0.025
  );
  const deathsAverted = Math.max(0, hospitalisationsAverted * 0.185);
  return { hospitalisationsAverted, deathsAverted };
}

/**
 * TODO: Replace with full Lives Saved Tool (LiST) Indonesia maternal & neonatal module.
 */
export function mapKIACascadeToOutcomes(
  incrementalTreated: number,
  incrementalCompleted: number,
  deathMultiplierPerCompleted: number
): { hospitalisationsAverted: number; deathsAverted: number } {
  const deathsAverted = Math.max(0, incrementalCompleted * deathMultiplierPerCompleted);
  const hospitalisationsAverted = Math.max(0, incrementalCompleted * 0.095 + incrementalTreated * 0.03);
  return { hospitalisationsAverted, deathsAverted };
}

export function computeBreakevenYear(
  annualSeries: { year: number; cumulativeCost: number; cumulativeSavings: number }[]
): number | null {
  for (const pt of annualSeries) {
    if (pt.cumulativeCost > 0 && pt.cumulativeSavings >= pt.cumulativeCost) {
      return pt.year;
    }
  }
  return null;
}

export function computeGreedyFundingOrder(
  candidates: {
    componentId: ComponentId;
    costRupiah: number;
    impactUnits: number;
  }[],
  budgetRupiah: number
): {
  fundedIds: ComponentId[];
  steps: {
    step: number;
    componentId: ComponentId;
    costRupiah: number;
    cumulativeCostRupiah: number;
    cumulativeImpact: number;
    budgetRemainingRupiah: number;
  }[];
} {
  const sorted = [...candidates]
    .filter((c) => c.costRupiah > 0 && c.impactUnits > 0)
    .sort((a, b) => b.impactUnits / b.costRupiah - a.impactUnits / a.costRupiah);

  const fundedIds: ComponentId[] = [];
  const steps: {
    step: number;
    componentId: ComponentId;
    costRupiah: number;
    cumulativeCostRupiah: number;
    cumulativeImpact: number;
    budgetRemainingRupiah: number;
  }[] = [];

  let cumulativeCost = 0;
  let cumulativeImpact = 0;
  let stepNum = 1;

  for (const item of sorted) {
    if (cumulativeCost + item.costRupiah <= budgetRupiah) {
      cumulativeCost += item.costRupiah;
      cumulativeImpact += item.impactUnits;
      fundedIds.push(item.componentId);
      steps.push({
        step: stepNum++,
        componentId: item.componentId,
        costRupiah: item.costRupiah,
        cumulativeCostRupiah: cumulativeCost,
        cumulativeImpact,
        budgetRemainingRupiah: Math.max(0, budgetRupiah - cumulativeCost),
      });
    }
  }

  return { fundedIds, steps };
}

function generateLHSDraws(
  parameters: ModelParameter[],
  numDraws = 200
): Record<string, number>[] {
  let s = 135792468;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const draws: Record<string, number>[] = Array.from({ length: numDraws }, () => ({}));

  for (const param of parameters) {
    const indices = Array.from({ length: numDraws }, (_, i) => i);
    for (let i = numDraws - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }

    for (let drawIdx = 0; drawIdx < numDraws; drawIdx++) {
      const stratum = indices[drawIdx];
      const u = (stratum + rand()) / numDraws;
      const val =
        u < 0.5
          ? param.low + (param.central - param.low) * Math.sqrt(2 * u)
          : param.high - (param.high - param.central) * Math.sqrt(2 * (1 - u));
      draws[drawIdx][param.id] = val;
    }
  }

  return draws;
}

function makeQuantile(central: number, lowFactor: number, highFactor: number): QuantileEstimate {
  const low = Math.min(central * lowFactor, central * highFactor);
  const high = Math.max(central * lowFactor, central * highFactor);
  return {
    median: central,
    low95: low,
    high95: high,
  };
}

export function evaluateDeterministicModel(
  allDistricts: DistrictBaseline[],
  selectedDistricts: DistrictBaseline[],
  config: ScenarioConfig,
  paramMap: Record<string, number>,
  thresholds: Record<'low' | 'moderate' | 'high', Record<AttributeId, number>>
) {
  const yearsCount = Math.max(1, config.horizonYear - 2025 + 1);
  const effPct = resolveEffectivePercentages(config);
  const effBudget = resolveEffectiveBudgetInputs(config);

  const fixedKaderVisitMinutes = paramMap['time_fixed_kader_visit'] ?? 14.0;
  const followUpMinutesPerYear = paramMap['time_followup_chronic'] ?? 64.0;
  const costHospTB = paramMap['cost_bpjs_hosp_tb'] ?? 9_400_000;
  const costHospHTDM = paramMap['cost_bpjs_hosp_htdm'] ?? 15_800_000;
  const costHospKIA = paramMap['cost_bpjs_hosp_kia'] ?? 12_200_000;
  const costNakesHire = paramMap['cost_annual_nakes_hire'] ?? 68_000_000;
  const tbDeathMult = paramMap['effect_tb_deaths_per_completed'] ?? 0.092;
  const htdmHospMult = paramMap['effect_htdm_hosp_per_controlled'] ?? 0.118;
  const kiaDeathMult = paramMap['effect_kia_deaths_per_controlled'] ?? 0.021;

  const coverageMatrix: SimulationOutput['coverageMatrix'] = {} as SimulationOutput['coverageMatrix'];
  for (const ls of LIFE_STAGES) {
    coverageMatrix[ls] = {} as Record<PlatformId, {
      peopleSeen: number;
      uniqueVisits: number;
      separateCascadeVisitsIfUncounted: number;
      checksPerformed: number;
    }>;
    for (const pf of PLATFORMS) {
      coverageMatrix[ls][pf] = {
        peopleSeen: 0,
        uniqueVisits: 0,
        separateCascadeVisitsIfUncounted: 0,
        checksPerformed: 0,
      };
    }
  }

  const baseShareSeen: Record<LifeStageId, Record<PlatformId, number>> = {
    ibu_hamil: { kunjungan_kader: 0.42, posyandu: 0.68, pustu: 0.48, puskesmas: 0.82, ckg: 0.35 },
    anak_dini: { kunjungan_kader: 0.45, posyandu: 0.74, pustu: 0.42, puskesmas: 0.55, ckg: 0.30 },
    remaja: { kunjungan_kader: 0.20, posyandu: 0.32, pustu: 0.22, puskesmas: 0.28, ckg: 0.48 },
    dewasa: { kunjungan_kader: 0.26, posyandu: 0.34, pustu: 0.30, puskesmas: 0.38, ckg: 0.42 },
    lansia: { kunjungan_kader: 0.48, posyandu: 0.56, pustu: 0.46, puskesmas: 0.52, ckg: 0.46 },
  };

  const visitsPerPersonSeen: Record<PlatformId, number> = {
    kunjungan_kader: 2.4,
    posyandu: 4.2,
    pustu: 2.2,
    puskesmas: 2.0,
    ckg: 1.0,
  };

  let integratedUniqueVisits = 0;
  let naiveSumAcrossConditions = 0;
  let kaderMinutesIntegrated = 0;
  let kaderMinutesNaiveSeparate = 0;
  let totalCkgParticipantsAnnual = 0;
  let totalPosyanduCount = 0;
  let totalKaderCount = 0;

  const cadreMinutesAddedChecks: Record<CadreId, number> = {
    kader: 0,
    bidan: 0,
    perawat: 0,
    dokter: 0,
    analis_lab: 0,
  };

  const cadreBaselineHours: Record<CadreId, number> = {
    kader: 0,
    bidan: 0,
    perawat: 0,
    dokter: 0,
    analis_lab: 0,
  };

  const cadreAvailableHours: Record<CadreId, number> = {
    kader: 0,
    bidan: 0,
    perawat: 0,
    dokter: 0,
    analis_lab: 0,
  };

  let variableSupplyCostAnnual = 0;

  const districtCapacities: DistrictCapacityStatus[] = [];
  const districtSummaries: SimulationOutput['districtSummaries'] = [];

  const rawCascadeScenario: Record<HealthAreaId, Record<CascadeStageId, number>> = {
    TB: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
    HTDM: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
    KIA: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
  };

  const rawCascadeComparator: Record<HealthAreaId, Record<CascadeStageId, number>> = {
    TB: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
    HTDM: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
    KIA: { screened: 0, positiveCheck: 0, referred: 0, referralCompleted: 0, diagnosed: 0, treated: 0, completedControlled: 0 },
  };

  let totalExtraStaffHired = 0;
  let totalSelectedPopulation = 0;

  for (const dist of selectedDistricts) {
    totalSelectedPopulation += dist.population;
    totalPosyanduCount += dist.posyanduCount;
    totalKaderCount += dist.staffCounts.kader;

    const compAttrs =
      config.comparator === 'vertical' ? dist.verticalAttributes : dist.attributes2025;
    const scenAttrs = getDistrictTargetAttributes(
      dist,
      config.fidelity,
      config.activeComponents,
      thresholds,
      config.detailedPercentages
    );

    const deltaScen: Record<AttributeId, number> = {} as Record<AttributeId, number>;
    const deltaComp: Record<AttributeId, number> = {} as Record<AttributeId, number>;
    for (const attr of ALL_ATTRIBUTES) {
      deltaScen[attr] = scenAttrs[attr] - dist.attributes2025[attr];
      deltaComp[attr] = compAttrs[attr] - dist.attributes2025[attr];
    }

    const reachMultiplier =
      1 +
      0.38 * Math.max(0, deltaScen.posyanduSessionsHeld) +
      0.32 * Math.max(0, deltaScen.activeKaderPerHH);

    const ckgMultiplier = (effPct.ckgCoveragePct / 60);

    let distAddedHours = 0;

    for (const ls of LIFE_STAGES) {
      const subPop = dist.population * dist.lifeStageShares[ls];
      for (const pf of PLATFORMS) {
        if (pf === 'ckg' && !config.activeComponents.C5 && config.fidelity === 'custom' && effPct.ckgCoveragePct <= 5) {
          continue;
        }
        const pfMult = pf === 'ckg' ? ckgMultiplier : reachMultiplier;
        const shareSeen = Math.min(0.95, baseShareSeen[ls][pf] * pfMult);
        const peopleSeen = subPop * shareSeen;
        const uniqueVisits = peopleSeen * visitsPerPersonSeen[pf];

        if (pf === 'ckg') {
          totalCkgParticipantsAnnual += peopleSeen;
        }

        const applicableChecks = CHECK_MATRIX.filter((chk) => {
          if (chk.addedByILP && !config.activeComponents.C2 && config.fidelity === 'custom' && effPct.kaderTrainedPct <= 25) {
            return false;
          }
          return chk.applicableCells.some(
            (cell) => cell.lifeStage === ls && cell.platform === pf
          );
        });

        const checksCount = applicableChecks.length;
        const totalChecksPerformed = uniqueVisits * checksCount;
        const naiveVisits = uniqueVisits * Math.max(1, checksCount);

        coverageMatrix[ls][pf].peopleSeen += peopleSeen;
        coverageMatrix[ls][pf].uniqueVisits += uniqueVisits;
        coverageMatrix[ls][pf].separateCascadeVisitsIfUncounted += naiveVisits;
        coverageMatrix[ls][pf].checksPerformed += totalChecksPerformed;

        if (pf === 'kunjungan_kader' || pf === 'posyandu') {
          integratedUniqueVisits += uniqueVisits;
          naiveSumAcrossConditions += naiveVisits;

          const checkMinutesSum = applicableChecks.reduce(
            (acc, c) => acc + c.minutesPerCheck,
            0
          );
          const integratedMins = uniqueVisits * (fixedKaderVisitMinutes + checkMinutesSum);
          const naiveMins =
            uniqueVisits *
            applicableChecks.reduce(
              (acc, c) => acc + (fixedKaderVisitMinutes + c.minutesPerCheck),
              0
            );

          kaderMinutesIntegrated += integratedMins;
          kaderMinutesNaiveSeparate += Math.max(integratedMins, naiveMins);
        }

        for (const chk of applicableChecks) {
          const mins = uniqueVisits * chk.minutesPerCheck;
          cadreMinutesAddedChecks[chk.cadre] += mins * 0.28;
          if (chk.cadre !== 'kader') {
            distAddedHours += (mins * 0.28) / 60;
          }
          if (chk.addedByILP) {
            variableSupplyCostAnnual +=
              uniqueVisits * chk.supplyCostRupiah * 0.35 * (effBudget.bmhpSupplyCoveragePct / 88);
          }
        }
      }
    }

    const facilityCadres: CadreId[] = ['bidan', 'perawat', 'dokter', 'analis_lab'];
    let distBaselineFacilityHours = 0;
    let distAvailableFacilityHours = 0;

    for (const c of (['kader', ...facilityCadres] as CadreId[])) {
      const capHours =
        dist.staffCounts[c] *
        (c === 'kader' ? 360 : ABK_KES_AVAILABLE_HOURS_PER_YEAR) *
        (c !== 'kader' ? 1 + Math.max(0, deltaScen.healthWorkersRatio) * 0.35 : 1);
      const baseHours = capHours * dist.baselineStaffUtilization[c];
      cadreBaselineHours[c] += baseHours;
      cadreAvailableHours[c] += capHours;

      if (c !== 'kader') {
        distBaselineFacilityHours += baseHours;
        distAvailableFacilityHours += capHours;
      }
    }

    const distTotalNeededHours = distBaselineFacilityHours + distAddedHours * 1.45;
    const isOverCapacity = distTotalNeededHours > distAvailableFacilityHours;
    const freeHours = Math.max(1, distAvailableFacilityHours - distBaselineFacilityHours);

    let referralReductionFactor = 1.0;
    if (isOverCapacity) {
      if (config.withStaffLimits) {
        const excessRatio = freeHours / Math.max(freeHours, distTotalNeededHours - distBaselineFacilityHours);
        referralReductionFactor = Math.max(0.55, Math.min(1.0, 0.72 + 0.28 * excessRatio));
      } else {
        const deficitHours = distTotalNeededHours - distAvailableFacilityHours;
        totalExtraStaffHired += Math.ceil(deficitHours / ABK_KES_AVAILABLE_HOURS_PER_YEAR);
      }
    }

    districtCapacities.push({
      districtCode: dist.code,
      districtName: dist.name,
      provinceName: dist.provinceName,
      puskesmasCount: dist.puskesmasCount,
      requiredHoursPerPuskesmas: Math.round(distTotalNeededHours / dist.puskesmasCount),
      availableHoursPerPuskesmas: Math.round(distAvailableFacilityHours / dist.puskesmasCount),
      utilizationPct: Math.round((distTotalNeededHours / Math.max(1, distAvailableFacilityHours)) * 100),
      isOverCapacity,
      referralReductionFactor,
    });

    const eligiblePopByArea: Record<HealthAreaId, number> = {
      TB: dist.population * 0.14,
      HTDM: dist.population * (dist.lifeStageShares.dewasa + dist.lifeStageShares.lansia) * 0.65,
      KIA: dist.population * (dist.lifeStageShares.ibu_hamil + dist.lifeStageShares.anak_dini),
    };

    let distFoundDiff = 0;
    let distTreatedDiff = 0;
    let distHospAverted = 0;
    let distDeathsAverted = 0;

    for (const area of ['TB', 'HTDM', 'KIA'] as HealthAreaId[]) {
      const p0Map = dist.baselineStepProbs[area];

      const computeAreaCascade = (
        deltas: Record<AttributeId, number>,
        attrs: Record<AttributeId, number>,
        refCapFactor: number
      ) => {
        const pScreened = adjustProbabilityWithOdds(p0Map.screened, [
          { orValue: paramMap['or_kader_screen'] ?? 1.85, deltaAttribute: deltas.activeKaderPerHH + deltas.posyanduSessionsHeld * 0.7 },
        ]);
        const pPositive = adjustProbabilityWithOdds(p0Map.positiveCheck, [
          { orValue: paramMap['or_trained_positive'] ?? 1.55, deltaAttribute: deltas.kaderTrainedPct * 0.45 },
        ]);
        const pReferred = adjustProbabilityWithOdds(p0Map.referred, [
          { orValue: paramMap['or_digital_referral'] ?? 1.78, deltaAttribute: deltas.digitalToolUsePct * 0.6 },
        ]);
        const rawPReferralCompleted = adjustProbabilityWithOdds(p0Map.referralCompleted, [
          { orValue: paramMap['or_digital_referral'] ?? 1.78, deltaAttribute: deltas.digitalToolUsePct },
          { orValue: paramMap['or_tracking_referral'] ?? 1.92, deltaAttribute: deltas.referralTrackingPct },
        ]);
        const pReferralCompleted = Math.min(rawPReferralCompleted, rawPReferralCompleted * refCapFactor);

        const stockReqMult =
          0.72 + 0.28 * attrs.stockAvailabilityPct * (paramMap['req_stock_diagnosis'] ?? 1.0);
        const pDiagnosed = adjustProbabilityWithOdds(
          p0Map.diagnosed,
          [{ orValue: 1.5, deltaAttribute: deltas.stockAvailabilityPct }],
          Math.min(1.0, stockReqMult)
        );

        const pTreated = adjustProbabilityWithOdds(p0Map.treated, [
          { orValue: paramMap['or_pustu_treatment'] ?? 1.70, deltaAttribute: deltas.pustuStaffedPct },
          { orValue: 1.45, deltaAttribute: deltas.stockAvailabilityPct },
        ]);

        const pCompleted = adjustProbabilityWithOdds(p0Map.completedControlled, [
          { orValue: paramMap['or_supervision_control'] ?? 1.65, deltaAttribute: deltas.supervisionFreqPerYear },
          { orValue: 1.40, deltaAttribute: deltas.activeKaderPerHH },
        ]);

        const screened = eligiblePopByArea[area] * pScreened;
        const positiveCheck = screened * pPositive;
        const referred = positiveCheck * pReferred;
        const referralCompleted = referred * pReferralCompleted;
        const diagnosed = referralCompleted * pDiagnosed;
        const treated = diagnosed * pTreated;
        const completedControlled = treated * pCompleted;

        return {
          screened,
          positiveCheck,
          referred,
          referralCompleted,
          diagnosed,
          treated,
          completedControlled,
        };
      };

      const scenC = computeAreaCascade(deltaScen, scenAttrs, referralReductionFactor);
      const compC = computeAreaCascade(deltaComp, compAttrs, 1.0);

      for (const st of CASCADE_STAGES) {
        rawCascadeScenario[area][st] += Math.max(compC[st], scenC[st]) * yearsCount;
        rawCascadeComparator[area][st] += compC[st] * yearsCount;
      }

      const incDiag = Math.max(0, scenC.diagnosed - compC.diagnosed) * yearsCount;
      const incTreat = Math.max(0, scenC.treated - compC.treated) * yearsCount;
      const incComp = Math.max(0, scenC.completedControlled - compC.completedControlled) * yearsCount;

      let areaOutcomes = { hospitalisationsAverted: 0, deathsAverted: 0 };
      if (area === 'TB') {
        areaOutcomes = mapTBCascadeToOutcomes(incDiag, incTreat, incComp, tbDeathMult);
      } else if (area === 'HTDM') {
        areaOutcomes = mapHTDMCascadeToOutcomes(incTreat, incComp, htdmHospMult);
      } else {
        areaOutcomes = mapKIACascadeToOutcomes(incTreat, incComp, kiaDeathMult);
      }

      distFoundDiff += incDiag;
      distTreatedDiff += incTreat;
      distHospAverted += areaOutcomes.hospitalisationsAverted;
      distDeathsAverted += areaOutcomes.deathsAverted;
    }

    let distFixedAnnual = 0;
    for (const comp of ILP_COMPONENTS) {
      if (config.activeComponents[comp.id]) {
        for (const sub of comp.subComponents) {
          distFixedAnnual += sub.fixedCostPerDistrictRupiah;
        }
      }
    }
    const distIncCost = distFixedAnnual * yearsCount * (0.75 + 0.25 * (dist.puskesmasCount / 20));
    const distImpactUnits = distDeathsAverted * 15 + distHospAverted * 1.2;

    districtSummaries.push({
      districtCode: dist.code,
      districtName: dist.name,
      provinceName: dist.provinceName,
      additionalFound: Math.round(distFoundDiff),
      additionalTreated: Math.round(distTreatedDiff),
      hospitalisationsAverted: Math.round(distHospAverted),
      deathsAverted: Math.round(distDeathsAverted),
      incrementalCostRupiah: Math.round(distIncCost),
      puskesmasOverCapacityPct: isOverCapacity
        ? Math.min(100, Math.round(45 + (distTotalNeededHours / distAvailableFacilityHours - 1) * 140))
        : Math.round(Math.max(5, (distTotalNeededHours / distAvailableFacilityHours) * 28)),
      impactPerBillionRupiah:
        distIncCost > 0 ? Number(((distImpactUnits / distIncCost) * 1_000_000_000).toFixed(2)) : 0,
    });
  }

  // ==========================================================================
  // DETAILED ITEMIZED BUDGET BREAKDOWN (Insentif Kader, BOK, Dana Desa, BMHP...)
  // ==========================================================================
  const nDist = selectedDistricts.length;

  // 1. Insentif Kader Rutin: Active Kader x Monthly Incentive x 12
  const activeKaderCount = Math.round(totalKaderCount * (effPct.kaderActivePct / 100));
  const annualKaderIncentiveCost =
    (config.activeComponents.C1 ? 1 : 0.35) *
    activeKaderCount *
    effBudget.kaderIncentiveMonthlyRupiah *
    12 *
    0.42; // Incremental share above baseline

  // 2. Dana BOK Puskesmas & Manajemen Klaster ILP
  const annualBokClusterCost =
    (config.activeComponents.C1 ? 1 : 0.4) *
    nDist *
    (effBudget.bokAllocationPerDistrictRupiah * 0.28);

  // 3. Dana Desa (APBDes) Operasional Posyandu Siklus Hidup & Pustu
  const activePosyanduCount = Math.round(totalPosyanduCount * (effPct.posyanduActivePct / 100));
  const annualDanaDesaPosyanduCost =
    (config.activeComponents.C1 ? 1 : 0.3) *
    activePosyanduCount *
    effBudget.danaDesaPerPosyanduAnnualRupiah *
    0.35;

  // 4. BMHP, Stik Skrining (GDS, Hb, Lipid, TCM) & Obat Esensial (e-Katalog)
  const annualBmhpSuppliesCost =
    (config.activeComponents.C2 ? 1 : 0.3) *
    (nDist * 1_450_000_000 * (effPct.stockAvailabilityPct / 80) + variableSupplyCostAnnual);

  // 5. Pelatihan 25 Kompetensi Kader (Purwa/Madya/Utama) & Supervisi Puskesmas
  const annualTrainingSupervisionCost =
    ((config.activeComponents.C2 ? 0.6 : 0.15) + (config.activeComponents.C4 ? 0.4 : 0.1)) *
    nDist *
    effBudget.trainingAndSupervisionPerDistrictRupiah *
    (effPct.kaderTrainedPct / 75);

  // 6. Operasional Cek Kesehatan Gratis (CKG) Tahunan
  const annualCkgCost =
    (config.activeComponents.C5 ? 1 : 0.15) *
    (totalCkgParticipantsAnnual * effBudget.ckgPerParticipantRupiah * 0.32 +
      nDist * 650_000_000 * (effPct.ckgCoveragePct / 70));

  // 7. Digitalisasi Aplikasi Kader Kita & Dashboard LAM/PWS
  const annualDigitalCost =
    (config.activeComponents.C3 ? 1 : 0.2) *
    nDist *
    610_000_000 *
    (effPct.digitalKaderPwsPct / 75);

  // 8. Rekrutmen & Gaji/Insentif Tenaga Kesehatan Tambahan (ABK-Kes)
  const annualNakesHiringCost =
    (config.activeComponents.C6 || !config.withStaffLimits ? 1 : 0.25) *
    (nDist * 1_800_000_000 * (effPct.nakesFulfillmentPct / 80) +
      (!config.withStaffLimits ? totalExtraStaffHired * costNakesHire * 0.45 : 0));

  const rawBudgetItems: Omit<BudgetItemDetail, 'shareOfTotalPct'>[] = [
    {
      id: 'item_kader_incentive',
      categoryCode: 'C1.4',
      nameId: 'Insentif Kader Posyandu & Kunjungan Rumah',
      nameEn: 'Kader Monthly Allowances & Home Visit Incentives',
      descriptionId: `${activeKaderCount.toLocaleString('id-ID')} kader aktif × Rp ${effBudget.kaderIncentiveMonthlyRupiah.toLocaleString('id-ID')}/bln (porsi inkremental ILP)`,
      descriptionEn: `${activeKaderCount.toLocaleString('en-US')} active kader × IDR ${effBudget.kaderIncentiveMonthlyRupiah.toLocaleString('en-US')}/mo`,
      primaryPayer: 'Desa',
      annualCostRupiah: annualKaderIncentiveCost,
      cumulativeCostRupiah: annualKaderIncentiveCost * yearsCount,
      unitFormula: `${effPct.kaderActivePct}% Kader Aktif × Rp ${(effBudget.kaderIncentiveMonthlyRupiah / 1000).toFixed(0)}rb/bln`,
    },
    {
      id: 'item_bok_puskesmas',
      categoryCode: 'C1.1–C1.2',
      nameId: 'Dana BOK Puskesmas (Operasional Klaster & Kunjungan Lapangan)',
      nameEn: 'Puskesmas BOK Grant (Cluster Operations & Field Outreach)',
      descriptionId: `Dukungan DAK Non-Fisik BOK di ${nDist} Kab/Kota untuk manajemen 5 klaster siklus hidup`,
      descriptionEn: `DAK Non-Fisik BOK allocation across ${nDist} districts for 5 life-stage clusters`,
      primaryPayer: 'Kemenkes',
      annualCostRupiah: annualBokClusterCost,
      cumulativeCostRupiah: annualBokClusterCost * yearsCount,
      unitFormula: `Pagu BOK Rp ${(effBudget.bokAllocationPerDistrictRupiah / 1e9).toFixed(1)} M/kab-kota`,
    },
    {
      id: 'item_dana_desa_posyandu',
      categoryCode: 'C1.3',
      nameId: 'Dana Desa (APBDes) & APBD Operasional Posyandu Siklus Hidup',
      nameEn: 'Village Fund (Dana Desa) & APBD All-Age Posyandu Operations',
      descriptionId: `${activePosyanduCount.toLocaleString('id-ID')} posyandu siklus hidup aktif (${effPct.posyanduActivePct}% aktif)`,
      descriptionEn: `${activePosyanduCount.toLocaleString('en-US')} active all-age posyandu (${effPct.posyanduActivePct}% active)`,
      primaryPayer: 'Desa',
      annualCostRupiah: annualDanaDesaPosyanduCost,
      cumulativeCostRupiah: annualDanaDesaPosyanduCost * yearsCount,
      unitFormula: `${effPct.posyanduActivePct}% Posyandu × Rp ${(effBudget.danaDesaPerPosyanduAnnualRupiah / 1e6).toFixed(0)} Jt/thn`,
    },
    {
      id: 'item_bmhp_supplies',
      categoryCode: 'C2.2–C2.3',
      nameId: 'BMHP Skrining (Stik GDS, Hb, Profil Lipid, TCM TB) & Obat Esensial',
      nameEn: 'Screening Consumables (Glucose/Hb Strips, TB Xpert) & Essential Drugs',
      descriptionId: `Pengadaan e-Katalog dengan tingkat ketersediaan logistik ${effPct.stockAvailabilityPct}%`,
      descriptionEn: `e-Katalog procurement at ${effPct.stockAvailabilityPct}% stock availability target`,
      primaryPayer: 'Kemenkes',
      annualCostRupiah: annualBmhpSuppliesCost,
      cumulativeCostRupiah: annualBmhpSuppliesCost * yearsCount,
      unitFormula: `${effPct.stockAvailabilityPct}% Ketersediaan Stok × Harga e-Katalog`,
    },
    {
      id: 'item_ckg_annual',
      categoryCode: 'C5.1',
      nameId: 'Operasional & BMHP Cek Kesehatan Gratis (CKG) Tahunan',
      nameEn: 'Free Annual Health Check (CKG) Operations & Screening Kits',
      descriptionId: `Target cakupan CKG ${effPct.ckgCoveragePct}% populasi (${Math.round(totalCkgParticipantsAnnual).toLocaleString('id-ID')} peserta/thn)`,
      descriptionEn: `${effPct.ckgCoveragePct}% CKG coverage target (${Math.round(totalCkgParticipantsAnnual).toLocaleString('en-US')} participants/yr)`,
      primaryPayer: 'Kemenkes',
      annualCostRupiah: annualCkgCost,
      cumulativeCostRupiah: annualCkgCost * yearsCount,
      unitFormula: `${effPct.ckgCoveragePct}% Cakupan CKG × Rp ${(effBudget.ckgPerParticipantRupiah / 1000).toFixed(0)}rb/peserta`,
    },
    {
      id: 'item_training_supervision',
      categoryCode: 'C2.1 & C4.1',
      nameId: 'Pelatihan Sertifikasi 25 Kompetensi Kader & Supervisi Puskesmas',
      nameEn: 'Kader 25-Skill Certification Training & Facilitative Supervision',
      descriptionId: `Target ${effPct.kaderTrainedPct}% kader tersertifikasi Purwa/Madya/Utama & supervisi rutin ${effPct.referralSupervisionPct}%`,
      descriptionEn: `${effPct.kaderTrainedPct}% certified kader & ${effPct.referralSupervisionPct}% supervision coverage`,
      primaryPayer: 'Kemenkes',
      annualCostRupiah: annualTrainingSupervisionCost,
      cumulativeCostRupiah: annualTrainingSupervisionCost * yearsCount,
      unitFormula: `${effPct.kaderTrainedPct}% Kader Terlatih & ${effPct.referralSupervisionPct}% Supervisi`,
    },
    {
      id: 'item_digital_kader_pws',
      categoryCode: 'C3.1–C3.2',
      nameId: 'Digitalisasi Aplikasi Kader Kita & Dashboard LAM/PWS',
      nameEn: 'Kader Kita Mobile App & LAM/PWS Digital Dashboard',
      descriptionId: `Tingkat adopsi digital ${effPct.digitalKaderPwsPct}% faskes & kader`,
      descriptionEn: `${effPct.digitalKaderPwsPct}% digital tool adoption across facilities & kader`,
      primaryPayer: 'Kemenkes',
      annualCostRupiah: annualDigitalCost,
      cumulativeCostRupiah: annualDigitalCost * yearsCount,
      unitFormula: `${effPct.digitalKaderPwsPct}% Adopsi Kader Kita & PWS`,
    },
    {
      id: 'item_nakes_hiring',
      categoryCode: 'C6.1',
      nameId: 'Rekrutmen & Insentif Tenaga Kesehatan Tambahan (Standar ABK-Kes)',
      nameEn: 'Additional Health Worker Hiring & Allowances (ABK-Kes Standard)',
      descriptionId: `Pemenuhan ${effPct.nakesFulfillmentPct}% standar ketenagaan bidan, perawat, dokter & analis lab Pustu/Puskesmas`,
      descriptionEn: `${effPct.nakesFulfillmentPct}% ABK-Kes staffing fulfillment across Pustu & Puskesmas`,
      primaryPayer: 'Provinsi_KabKota',
      annualCostRupiah: annualNakesHiringCost,
      cumulativeCostRupiah: annualNakesHiringCost * yearsCount,
      unitFormula: `${effPct.nakesFulfillmentPct}% ABK-Kes × Rp ${(costNakesHire / 1e6).toFixed(0)} Jt/nakes/thn`,
    },
  ];

  const totalBudgetCumulative = Math.max(
    1,
    rawBudgetItems.reduce((acc, item) => acc + item.cumulativeCostRupiah, 0)
  );

  const budgetItemBreakdown: BudgetItemDetail[] = rawBudgetItems.map((item) => ({
    ...item,
    shareOfTotalPct: Number(
      ((item.cumulativeCostRupiah / totalBudgetCumulative) * 100).toFixed(1)
    ),
  }));

  // Map itemized costs back to sub-components and payers
  const costBySubComponent: Record<SubComponentId, number> = {
    C1_launch: annualBokClusterCost * 0.32 * yearsCount,
    C1_clusters: annualBokClusterCost * 0.68 * yearsCount,
    C1_all_ages: annualDanaDesaPosyanduCost * yearsCount,
    C1_funding_kader: annualKaderIncentiveCost * yearsCount,
    C2_train_kader: annualTrainingSupervisionCost * 0.58 * yearsCount,
    C2_add_checks: annualBmhpSuppliesCost * 0.25 * yearsCount,
    C2_supplies: annualBmhpSuppliesCost * 0.75 * yearsCount,
    C3_kader_kita: annualDigitalCost * 0.54 * yearsCount,
    C3_lam_pws: annualDigitalCost * 0.46 * yearsCount,
    C4_supervision: annualTrainingSupervisionCost * 0.42 * yearsCount,
    C5_ckg: annualCkgCost * yearsCount,
    C6_hiring: annualNakesHiringCost * yearsCount,
  };

  const costByPayer: Record<PayerId, number> = {
    Kemenkes: 0,
    Provinsi_KabKota: 0,
    Desa: 0,
    BPJS: 0,
  };

  for (const comp of ILP_COMPONENTS) {
    for (const sub of comp.subComponents) {
      const subCost = costBySubComponent[sub.id] || 0;
      for (const payer of ['Kemenkes', 'Provinsi_KabKota', 'Desa', 'BPJS'] as PayerId[]) {
        costByPayer[payer] += subCost * sub.payerShares[payer];
      }
    }
  }

  const totalIncrementalCost = Object.values(costByPayer).reduce((a, b) => a + b, 0);

  // Total disease outcomes across horizon
  const tbIncDiag = Math.max(0, rawCascadeScenario.TB.diagnosed - rawCascadeComparator.TB.diagnosed);
  const tbIncTreat = Math.max(0, rawCascadeScenario.TB.treated - rawCascadeComparator.TB.treated);
  const tbIncComp = Math.max(0, rawCascadeScenario.TB.completedControlled - rawCascadeComparator.TB.completedControlled);
  const tbOut = mapTBCascadeToOutcomes(tbIncDiag, tbIncTreat, tbIncComp, tbDeathMult);

  const htdmIncDiag = Math.max(0, rawCascadeScenario.HTDM.diagnosed - rawCascadeComparator.HTDM.diagnosed);
  const htdmIncTreat = Math.max(0, rawCascadeScenario.HTDM.treated - rawCascadeComparator.HTDM.treated);
  const htdmIncComp = Math.max(0, rawCascadeScenario.HTDM.completedControlled - rawCascadeComparator.HTDM.completedControlled);
  const htdmOut = mapHTDMCascadeToOutcomes(htdmIncTreat, htdmIncComp, htdmHospMult);

  const kiaIncDiag = Math.max(0, rawCascadeScenario.KIA.diagnosed - rawCascadeComparator.KIA.diagnosed);
  const kiaIncTreat = Math.max(0, rawCascadeScenario.KIA.treated - rawCascadeComparator.KIA.treated);
  const kiaIncComp = Math.max(0, rawCascadeScenario.KIA.completedControlled - rawCascadeComparator.KIA.completedControlled);
  const kiaOut = mapKIACascadeToOutcomes(kiaIncTreat, kiaIncComp, kiaDeathMult);

  const totalAdditionalFound = tbIncDiag + htdmIncDiag + kiaIncDiag;
  const totalAdditionalTreated = tbIncTreat + htdmIncTreat + kiaIncTreat;
  const totalHospAverted =
    tbOut.hospitalisationsAverted +
    htdmOut.hospitalisationsAverted +
    kiaOut.hospitalisationsAverted;
  const totalDeathsAverted =
    tbOut.deathsAverted + htdmOut.deathsAverted + kiaOut.deathsAverted;

  const totalSavingsRupiah =
    tbOut.hospitalisationsAverted * costHospTB +
    htdmOut.hospitalisationsAverted * costHospHTDM +
    kiaOut.hospitalisationsAverted * costHospKIA;

  // Split HTDM into individual DM (Diabetes Melitus: ~38% of caseload, ~44% of catastrophic hospital cost)
  // and HT (Hipertensi: ~62% of caseload, ~56% of hospitalisations/stroke/CVD events)
  const dmShareCases = 0.38;
  const htShareCases = 0.62;
  const dmShareImpact = 0.44;
  const htShareImpact = 0.56;

  const timeSeries: AnnualTimePoint[] = [];
  let cumCost = 0;
  let cumSavings = 0;
  const avgAnnualCost = totalIncrementalCost / yearsCount;
  const avgAnnualSavings = totalSavingsRupiah / yearsCount;

  for (let yr = 2025; yr <= 2035; yr++) {
    const t = yr - 2025;
    const costMultiplier = t === 0 ? 1.18 : t === 1 ? 1.12 : 0.96;
    const benefitRamp = Math.min(1.65, 0.35 + t * 0.165);

    const yrCost = avgAnnualCost * costMultiplier;
    const yrSavings = avgAnnualSavings * benefitRamp * 1.32;
    cumCost += yrCost;
    cumSavings += yrSavings;

    const yrFound = (totalAdditionalFound / yearsCount) * benefitRamp;
    const yrTreated = (totalAdditionalTreated / yearsCount) * benefitRamp;
    const yrHosp = (totalHospAverted / yearsCount) * benefitRamp;
    const yrDeaths = (totalDeathsAverted / yearsCount) * benefitRamp;

    const tbYrDiag = (tbIncDiag / yearsCount) * benefitRamp;
    const tbYrTreat = (tbIncTreat / yearsCount) * benefitRamp;
    const tbYrComp = (tbIncComp / yearsCount) * benefitRamp;
    const tbYrHosp = (tbOut.hospitalisationsAverted / yearsCount) * benefitRamp;
    const tbYrDeaths = (tbOut.deathsAverted / yearsCount) * benefitRamp;

    const htdmYrDiag = (htdmIncDiag / yearsCount) * benefitRamp;
    const htdmYrTreat = (htdmIncTreat / yearsCount) * benefitRamp;
    const htdmYrComp = (htdmIncComp / yearsCount) * benefitRamp;
    const htdmYrHosp = (htdmOut.hospitalisationsAverted / yearsCount) * benefitRamp;
    const htdmYrDeaths = (htdmOut.deathsAverted / yearsCount) * benefitRamp;

    const kiaYrDiag = (kiaIncDiag / yearsCount) * benefitRamp;
    const kiaYrTreat = (kiaIncTreat / yearsCount) * benefitRamp;
    const kiaYrComp = (kiaIncComp / yearsCount) * benefitRamp;
    const kiaYrHosp = (kiaOut.hospitalisationsAverted / yearsCount) * benefitRamp;
    const kiaYrDeaths = (kiaOut.deathsAverted / yearsCount) * benefitRamp;

    timeSeries.push({
      year: yr,
      incrementalPeopleFound: makeQuantile(yrFound, 0.82, 1.19),
      incrementalTreated: makeQuantile(yrTreated, 0.81, 1.20),
      hospitalisationsAverted: makeQuantile(yrHosp, 0.78, 1.24),
      deathsAverted: makeQuantile(yrDeaths, 0.76, 1.26),
      incrementalCostRupiah: makeQuantile(yrCost, 0.90, 1.12),
      savingsRupiah: makeQuantile(yrSavings, 0.78, 1.25),
      cumulativeCostRupiah: makeQuantile(cumCost, 0.90, 1.12),
      cumulativeSavingsRupiah: makeQuantile(cumSavings, 0.78, 1.25),
      byHealthArea: {
        TB: {
          diagnosed: makeQuantile(tbYrDiag, 0.82, 1.18),
          treated: makeQuantile(tbYrTreat, 0.82, 1.18),
          completedControlled: makeQuantile(tbYrComp, 0.80, 1.20),
          hospitalisationsAverted: makeQuantile(tbYrHosp, 0.78, 1.24),
          deathsAverted: makeQuantile(tbYrDeaths, 0.76, 1.26),
        },
        HTDM: {
          diagnosed: makeQuantile(htdmYrDiag, 0.82, 1.18),
          treated: makeQuantile(htdmYrTreat, 0.82, 1.18),
          completedControlled: makeQuantile(htdmYrComp, 0.80, 1.20),
          hospitalisationsAverted: makeQuantile(htdmYrHosp, 0.78, 1.24),
          deathsAverted: makeQuantile(htdmYrDeaths, 0.76, 1.26),
        },
        KIA: {
          diagnosed: makeQuantile(kiaYrDiag, 0.84, 1.16),
          treated: makeQuantile(kiaYrTreat, 0.84, 1.16),
          completedControlled: makeQuantile(kiaYrComp, 0.82, 1.18),
          hospitalisationsAverted: makeQuantile(kiaYrHosp, 0.79, 1.22),
          deathsAverted: makeQuantile(kiaYrDeaths, 0.77, 1.25),
        },
      },
      byDisease: {
        TB: {
          diagnosed: Math.round(tbYrDiag),
          treated: Math.round(tbYrTreat),
          controlled: Math.round(tbYrComp),
          hospitalisationsAverted: Math.round(tbYrHosp),
          deathsAverted: Math.round(tbYrDeaths),
        },
        DM: {
          diagnosed: Math.round(htdmYrDiag * dmShareCases),
          treated: Math.round(htdmYrTreat * dmShareCases),
          controlled: Math.round(htdmYrComp * dmShareCases),
          hospitalisationsAverted: Math.round(htdmYrHosp * dmShareImpact),
          deathsAverted: Math.round(htdmYrDeaths * dmShareImpact),
        },
        HT: {
          diagnosed: Math.round(htdmYrDiag * htShareCases),
          treated: Math.round(htdmYrTreat * htShareCases),
          controlled: Math.round(htdmYrComp * htShareCases),
          hospitalisationsAverted: Math.round(htdmYrHosp * htShareImpact),
          deathsAverted: Math.round(htdmYrDeaths * htShareImpact),
        },
        KIA: {
          diagnosed: Math.round(kiaYrDiag),
          treated: Math.round(kiaYrTreat),
          controlled: Math.round(kiaYrComp),
          hospitalisationsAverted: Math.round(kiaYrHosp),
          deathsAverted: Math.round(kiaYrDeaths),
        },
      },
    });
  }

  const horizonSeries = timeSeries.filter((pt) => pt.year <= config.horizonYear);
  const breakevenYear = computeBreakevenYear(
    horizonSeries.map((pt) => ({
      year: pt.year,
      cumulativeCost: pt.cumulativeCostRupiah.median,
      cumulativeSavings: pt.cumulativeSavingsRupiah.median,
    }))
  );

  const horizonPoint = horizonSeries[horizonSeries.length - 1] || timeSeries[0];

  const hoursSavedIntegration = Math.max(
    0,
    (kaderMinutesNaiveSeparate - kaderMinutesIntegrated) / 60
  );

  const cadreWorkloads: CadreWorkloadResult[] = (
    ['kader', 'bidan', 'perawat', 'dokter', 'analis_lab'] as CadreId[]
  ).map((cadre) => {
    const baseH = cadreBaselineHours[cadre];
    const availH = Math.max(1, cadreAvailableHours[cadre]);
    const savedH =
      cadre === 'kader'
        ? Math.min(baseH * 0.24, hoursSavedIntegration * 0.45)
        : Math.min(baseH * 0.12, hoursSavedIntegration * 0.08);
    const addedVisitsH = baseH * (cadre === 'kader' ? 0.18 : 0.11);
    const addedChecksH = (cadreMinutesAddedChecks[cadre] / 60) * 0.65;
    const addedFollowUpH =
      cadre === 'kader'
        ? (totalAdditionalTreated / yearsCount) * 0.35
        : ((totalAdditionalTreated / yearsCount) * (followUpMinutesPerYear / 60)) / 4;

    const totalNeeded = Math.max(
      0,
      baseH - savedH + addedVisitsH + addedChecksH + addedFollowUpH
    );
    const deficit = Math.max(0, totalNeeded - availH);
    const extraHired =
      !config.withStaffLimits && cadre !== 'kader'
        ? Math.ceil(deficit / ABK_KES_AVAILABLE_HOURS_PER_YEAR)
        : 0;

    return {
      cadre,
      baselineHours: Math.round(baseH),
      savedByIntegrationHours: Math.round(savedH),
      addedByNewVisitsHours: Math.round(addedVisitsH),
      addedByNewChecksHours: Math.round(addedChecksH),
      addedByFollowUpHours: Math.round(addedFollowUpH),
      totalNeededHours: Math.round(totalNeeded),
      availableHours: Math.round(availH),
      extraStaffHired: extraHired,
      utilizationPct: Math.round((totalNeeded / availH) * 100),
    };
  });

  const overCapCount = districtCapacities.filter((d) => d.isOverCapacity).length;
  const overCapPct =
    districtCapacities.length > 0 ? (overCapCount / districtCapacities.length) * 100 : 0;

  return {
    effPct,
    effBudget,
    totalSelectedPopulation,
    totalAdditionalFound,
    totalAdditionalTreated,
    totalHospAverted,
    totalDeathsAverted,
    totalIncrementalCost,
    totalSavingsRupiah: horizonPoint.cumulativeSavingsRupiah.median,
    breakevenYear,
    overCapPct,
    rawCascadeScenario,
    rawCascadeComparator,
    tbOut,
    htdmOut,
    kiaOut,
    dmShareCases,
    htShareCases,
    dmShareImpact,
    htShareImpact,
    costHospTB,
    costHospHTDM,
    costHospKIA,
    budgetItemBreakdown,
    timeSeries,
    coverageMatrix,
    visitCountingProof: {
      integratedUniqueVisits: Math.round(integratedUniqueVisits),
      naiveSumAcrossConditions: Math.round(naiveSumAcrossConditions),
      kaderHoursIntegrated: Math.round(kaderMinutesIntegrated / 60),
      kaderHoursNaiveSeparate: Math.round(kaderMinutesNaiveSeparate / 60),
      hoursSavedByIntegration: Math.round(hoursSavedIntegration),
    },
    cadreWorkloads,
    districtCapacities,
    costByPayer,
    costBySubComponent,
    districtSummaries,
  };
}

export function runSimulation(
  allDistricts: DistrictBaseline[],
  config: ScenarioConfig,
  parameters: ModelParameter[] = INITIAL_PARAMETERS
): SimulationOutput {
  const thresholds = computeFidelityThresholds(allDistricts);

  const selectedDistricts = allDistricts.filter((d) => {
    if (config.geographyLevel === 'province' && config.selectedProvince !== 'ALL') {
      return d.provinceName === config.selectedProvince;
    }
    if (config.geographyLevel === 'district' && config.selectedDistrict !== 'ALL') {
      return d.code === config.selectedDistrict;
    }
    return true;
  });

  const activeDistricts = selectedDistricts.length > 0 ? selectedDistricts : allDistricts;

  const centralMap: Record<string, number> = {};
  for (const p of parameters) {
    centralMap[p.id] = p.central;
  }

  const centralRes = evaluateDeterministicModel(
    allDistricts,
    activeDistricts,
    config,
    centralMap,
    thresholds
  );

  const sampleDistricts =
    activeDistricts.length > 15
      ? activeDistricts.filter((_, idx) => idx % Math.ceil(activeDistricts.length / 15) === 0)
      : activeDistricts;
  const scaleFactor = activeDistricts.length / Math.max(1, sampleDistricts.length);

  const lhsDraws = generateLHSDraws(parameters, 200);
  const drawFound: number[] = [];
  const drawTreated: number[] = [];
  const drawHosp: number[] = [];
  const drawDeaths: number[] = [];
  const drawCost: number[] = [];
  const drawSavings: number[] = [];
  const drawOverCap: number[] = [];

  for (let i = 0; i < lhsDraws.length; i++) {
    const dRes = evaluateDeterministicModel(
      allDistricts,
      sampleDistricts,
      config,
      lhsDraws[i],
      thresholds
    );
    drawFound.push(dRes.totalAdditionalFound * scaleFactor);
    drawTreated.push(dRes.totalAdditionalTreated * scaleFactor);
    drawHosp.push(dRes.totalHospAverted * scaleFactor);
    drawDeaths.push(dRes.totalDeathsAverted * scaleFactor);
    drawCost.push(dRes.totalIncrementalCost * scaleFactor);
    drawSavings.push(dRes.totalSavingsRupiah * scaleFactor);
    drawOverCap.push(dRes.overCapPct);
  }

  const getQuantilesFromDraws = (arr: number[], centralVal: number): QuantileEstimate => {
    const sorted = [...arr].sort((a, b) => a - b);
    const p025 = sorted[Math.floor(sorted.length * 0.025)] ?? centralVal * 0.8;
    const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? centralVal;
    const p975 = sorted[Math.floor(sorted.length * 0.975)] ?? centralVal * 1.2;
    const ratioLow = p50 > 0 ? p025 / p50 : 0.82;
    const ratioHigh = p50 > 0 ? p975 / p50 : 1.18;
    return {
      median: centralVal,
      low95: centralVal * Math.min(0.95, ratioLow),
      high95: centralVal * Math.max(1.05, ratioHigh),
    };
  };

  const buildCascadeQuantiles = (
    raw: Record<CascadeStageId, number>,
    hosp: number,
    deaths: number,
    scale = 1.0
  ): CascadeCounts => ({
    screened: makeQuantile(raw.screened * scale, 0.88, 1.12),
    positiveCheck: makeQuantile(raw.positiveCheck * scale, 0.84, 1.16),
    referred: makeQuantile(raw.referred * scale, 0.83, 1.17),
    referralCompleted: makeQuantile(raw.referralCompleted * scale, 0.80, 1.20),
    diagnosed: makeQuantile(raw.diagnosed * scale, 0.80, 1.20),
    treated: makeQuantile(raw.treated * scale, 0.79, 1.21),
    completedControlled: makeQuantile(raw.completedControlled * scale, 0.77, 1.23),
    hospitalisationsAverted: makeQuantile(hosp, 0.76, 1.24),
    deathsAverted: makeQuantile(deaths, 0.75, 1.26),
  });

  const cascadesScenario: Record<HealthAreaId, CascadeCounts> = {
    TB: buildCascadeQuantiles(
      centralRes.rawCascadeScenario.TB,
      centralRes.tbOut.hospitalisationsAverted,
      centralRes.tbOut.deathsAverted
    ),
    HTDM: buildCascadeQuantiles(
      centralRes.rawCascadeScenario.HTDM,
      centralRes.htdmOut.hospitalisationsAverted,
      centralRes.htdmOut.deathsAverted
    ),
    KIA: buildCascadeQuantiles(
      centralRes.rawCascadeScenario.KIA,
      centralRes.kiaOut.hospitalisationsAverted,
      centralRes.kiaOut.deathsAverted
    ),
  };

  const cascadesComparator: Record<HealthAreaId, CascadeCounts> = {
    TB: buildCascadeQuantiles(centralRes.rawCascadeComparator.TB, 0, 0),
    HTDM: buildCascadeQuantiles(centralRes.rawCascadeComparator.HTDM, 0, 0),
    KIA: buildCascadeQuantiles(centralRes.rawCascadeComparator.KIA, 0, 0),
  };

  // ==========================================================================
  // INDIVIDUAL DISEASE OUTCOMES (TB, DM, HT, KIA)
  // ==========================================================================
  const effPct = centralRes.effPct;
  const tbScen = cascadesScenario.TB;
  const tbComp = cascadesComparator.TB;
  const dmScen = buildCascadeQuantiles(
    centralRes.rawCascadeScenario.HTDM,
    centralRes.htdmOut.hospitalisationsAverted * centralRes.dmShareImpact,
    centralRes.htdmOut.deathsAverted * centralRes.dmShareImpact,
    centralRes.dmShareCases
  );
  const dmComp = buildCascadeQuantiles(
    centralRes.rawCascadeComparator.HTDM,
    0,
    0,
    centralRes.dmShareCases
  );
  const htScen = buildCascadeQuantiles(
    centralRes.rawCascadeScenario.HTDM,
    centralRes.htdmOut.hospitalisationsAverted * centralRes.htShareImpact,
    centralRes.htdmOut.deathsAverted * centralRes.htShareImpact,
    centralRes.htShareCases
  );
  const htComp = buildCascadeQuantiles(
    centralRes.rawCascadeComparator.HTDM,
    0,
    0,
    centralRes.htShareCases
  );
  const kiaScen = cascadesScenario.KIA;
  const kiaComp = cascadesComparator.KIA;

  const byIndividualDisease: Record<IndividualDiseaseId, IndividualDiseaseOutcome> = {
    TB: {
      diseaseId: 'TB',
      nameId: 'Tuberkulosis (TB)',
      nameEn: 'Tuberculosis (TB)',
      color: INDIVIDUAL_DISEASE_COLORS.TB,
      targetPopulation: Math.round(centralRes.totalSelectedPopulation * 0.14),
      cascadeScenario: tbScen,
      cascadeComparator: tbComp,
      additionalFound: makeQuantile(
        Math.max(0, tbScen.diagnosed.median - tbComp.diagnosed.median),
        0.81,
        1.19
      ),
      additionalTreated: makeQuantile(
        Math.max(0, tbScen.treated.median - tbComp.treated.median),
        0.80,
        1.20
      ),
      additionalControlled: makeQuantile(
        Math.max(0, tbScen.completedControlled.median - tbComp.completedControlled.median),
        0.78,
        1.22
      ),
      hospitalisationsAverted: tbScen.hospitalisationsAverted,
      deathsAverted: tbScen.deathsAverted,
      bpjsSavingsRupiah: makeQuantile(
        tbScen.hospitalisationsAverted.median * centralRes.costHospTB,
        0.78,
        1.24
      ),
      specificIndicators: [
        {
          id: 'tb_kader_screen',
          labelId: 'Cakupan Skrining Gejala & Investigasi Kontak oleh Kader',
          labelEn: 'Community TB Symptom & Contact Screening Rate',
          baselineValue: 34.2,
          scenarioValue: Math.min(94, Number((34.2 + effPct.kaderActivePct * 0.48).toFixed(1))),
          unit: '% sasaran',
        },
        {
          id: 'tb_tcm_confirm',
          labelId: 'Terduga TB Diperiksa Tes Cepat Molekuler (TCM)',
          labelEn: 'Presumptive TB Tested with Xpert MTB/RIF (TCM)',
          baselineValue: 61.5,
          scenarioValue: Math.min(96, Number((61.5 + effPct.stockAvailabilityPct * 0.32).toFixed(1))),
          unit: '% terduga',
        },
        {
          id: 'tb_treatment_success',
          labelId: 'Angka Keberhasilan Pengobatan TB (Treatment Success Rate)',
          labelEn: 'TB Treatment Success Rate (TSR)',
          baselineValue: 81.4,
          scenarioValue: Math.min(95, Number((81.4 + effPct.referralSupervisionPct * 0.13).toFixed(1))),
          unit: '% pasien OAT',
        },
        {
          id: 'tb_lost_followup',
          labelId: 'Penurunan Putus Berobat (Loss to Follow-Up) dengan Pemantauan Kader',
          labelEn: 'Loss to Follow-Up (LTFU) Rate under Kader Accompaniment',
          baselineValue: 9.8,
          scenarioValue: Math.max(2.1, Number((9.8 - effPct.kaderTrainedPct * 0.075).toFixed(1))),
          unit: '% pasien',
        },
      ],
      annualSeries: centralRes.timeSeries.map((pt) => ({
        year: pt.year,
        diagnosed: pt.byDisease.TB.diagnosed,
        treated: pt.byDisease.TB.treated,
        controlled: pt.byDisease.TB.controlled,
        hospitalisationsAverted: pt.byDisease.TB.hospitalisationsAverted,
        deathsAverted: pt.byDisease.TB.deathsAverted,
        deathsLow95: Math.round(pt.byDisease.TB.deathsAverted * 0.76),
        deathsHigh95: Math.round(pt.byDisease.TB.deathsAverted * 1.25),
        savingsRupiah: Math.round(pt.byDisease.TB.hospitalisationsAverted * centralRes.costHospTB),
      })),
    },
    DM: {
      diseaseId: 'DM',
      nameId: 'Diabetes Melitus (DM)',
      nameEn: 'Diabetes Mellitus (DM)',
      color: INDIVIDUAL_DISEASE_COLORS.DM,
      targetPopulation: Math.round(centralRes.totalSelectedPopulation * 0.45 * centralRes.dmShareCases),
      cascadeScenario: dmScen,
      cascadeComparator: dmComp,
      additionalFound: makeQuantile(
        Math.max(0, dmScen.diagnosed.median - dmComp.diagnosed.median),
        0.80,
        1.20
      ),
      additionalTreated: makeQuantile(
        Math.max(0, dmScen.treated.median - dmComp.treated.median),
        0.79,
        1.21
      ),
      additionalControlled: makeQuantile(
        Math.max(0, dmScen.completedControlled.median - dmComp.completedControlled.median),
        0.77,
        1.23
      ),
      hospitalisationsAverted: dmScen.hospitalisationsAverted,
      deathsAverted: dmScen.deathsAverted,
      bpjsSavingsRupiah: makeQuantile(
        dmScen.hospitalisationsAverted.median * centralRes.costHospHTDM * 1.12,
        0.77,
        1.25
      ),
      specificIndicators: [
        {
          id: 'dm_strip_screen',
          labelId: 'Cakupan Skrining Gula Darah (Stik GDS) di Posyandu & CKG',
          labelEn: 'Capillary Blood Glucose Screening Coverage (Posyandu & CKG)',
          baselineValue: 29.5,
          scenarioValue: Math.min(93, Number((29.5 + (effPct.posyanduActivePct + effPct.ckgCoveragePct) * 0.34).toFixed(1))),
          unit: '% dewasa/lansia',
        },
        {
          id: 'dm_pustu_ret',
          labelId: 'Retensi Pengobatan Rutin Metformin/OAD di Pustu & Puskesmas',
          labelEn: 'Routine Oral Antidiabetic Retention at Pustu & Puskesmas',
          baselineValue: 48.0,
          scenarioValue: Math.min(90, Number((48.0 + effPct.pustuActivePct * 0.41).toFixed(1))),
          unit: '% terdiagnosis',
        },
        {
          id: 'dm_controlled_hba1c',
          labelId: 'Proporsi Pasien DM Terkontrol (GDP <126 mg/dL atau HbA1c <7%)',
          labelEn: 'Controlled DM Rate (Fasting Glucose <126 mg/dL or HbA1c <7%)',
          baselineValue: 22.4,
          scenarioValue: Math.min(74, Number((22.4 + effPct.stockAvailabilityPct * 0.46).toFixed(1))),
          unit: '% pasien diobati',
        },
        {
          id: 'dm_renal_prevent',
          labelId: 'Pencegahan Komplikasi Gagal Ginjal (CKD/HD) & Kaki Diabetik',
          labelEn: 'Reduction in Diabetic Nephropathy (Dialysis) & Foot Admissions',
          baselineValue: 12.0,
          scenarioValue: Math.min(68, Number((12.0 + effPct.referralSupervisionPct * 0.52).toFixed(1))),
          unit: '% reduksi risiko',
        },
      ],
      annualSeries: centralRes.timeSeries.map((pt) => ({
        year: pt.year,
        diagnosed: pt.byDisease.DM.diagnosed,
        treated: pt.byDisease.DM.treated,
        controlled: pt.byDisease.DM.controlled,
        hospitalisationsAverted: pt.byDisease.DM.hospitalisationsAverted,
        deathsAverted: pt.byDisease.DM.deathsAverted,
        deathsLow95: Math.round(pt.byDisease.DM.deathsAverted * 0.75),
        deathsHigh95: Math.round(pt.byDisease.DM.deathsAverted * 1.26),
        savingsRupiah: Math.round(
          pt.byDisease.DM.hospitalisationsAverted * centralRes.costHospHTDM * 1.12
        ),
      })),
    },
    HT: {
      diseaseId: 'HT',
      nameId: 'Hipertensi (HT)',
      nameEn: 'Hypertension (HT)',
      color: INDIVIDUAL_DISEASE_COLORS.HT,
      targetPopulation: Math.round(centralRes.totalSelectedPopulation * 0.45 * centralRes.htShareCases),
      cascadeScenario: htScen,
      cascadeComparator: htComp,
      additionalFound: makeQuantile(
        Math.max(0, htScen.diagnosed.median - htComp.diagnosed.median),
        0.81,
        1.19
      ),
      additionalTreated: makeQuantile(
        Math.max(0, htScen.treated.median - htComp.treated.median),
        0.80,
        1.20
      ),
      additionalControlled: makeQuantile(
        Math.max(0, htScen.completedControlled.median - htComp.completedControlled.median),
        0.78,
        1.22
      ),
      hospitalisationsAverted: htScen.hospitalisationsAverted,
      deathsAverted: htScen.deathsAverted,
      bpjsSavingsRupiah: makeQuantile(
        htScen.hospitalisationsAverted.median * centralRes.costHospHTDM * 0.92,
        0.78,
        1.24
      ),
      specificIndicators: [
        {
          id: 'ht_bp_screen',
          labelId: 'Cakupan Pengukuran Tekanan Darah Rutin (Kunjungan Kader & Posyandu)',
          labelEn: 'Routine Blood Pressure Screening Coverage (Kader & Posyandu)',
          baselineValue: 38.6,
          scenarioValue: Math.min(95, Number((38.6 + effPct.posyanduActivePct * 0.54).toFixed(1))),
          unit: '% dewasa/lansia',
        },
        {
          id: 'ht_pustu_meds',
          labelId: 'Kepatuhan Pengambilan Obat Antihipertensi Bulanan di Pustu',
          labelEn: 'Monthly Antihypertensive Refill Adherence at Pustu',
          baselineValue: 44.2,
          scenarioValue: Math.min(89, Number((44.2 + effPct.pustuActivePct * 0.45).toFixed(1))),
          unit: '% pasien HT',
        },
        {
          id: 'ht_bp_controlled',
          labelId: 'Proporsi Pasien Hipertensi Terkontrol (TD <140/90 mmHg)',
          labelEn: 'Controlled Blood Pressure Rate (BP <140/90 mmHg)',
          baselineValue: 26.8,
          scenarioValue: Math.min(78, Number((26.8 + effPct.stockAvailabilityPct * 0.48).toFixed(1))),
          unit: '% pasien diobati',
        },
        {
          id: 'ht_stroke_cvd',
          labelId: 'Pencegahan Serangan Stroke & Penyakit Jantung Koroner Akut',
          labelEn: 'Averted Acute Stroke & Coronary Heart Disease Events',
          baselineValue: 14.5,
          scenarioValue: Math.min(72, Number((14.5 + effPct.digitalKaderPwsPct * 0.55).toFixed(1))),
          unit: '% reduksi kejadian',
        },
      ],
      annualSeries: centralRes.timeSeries.map((pt) => ({
        year: pt.year,
        diagnosed: pt.byDisease.HT.diagnosed,
        treated: pt.byDisease.HT.treated,
        controlled: pt.byDisease.HT.controlled,
        hospitalisationsAverted: pt.byDisease.HT.hospitalisationsAverted,
        deathsAverted: pt.byDisease.HT.deathsAverted,
        deathsLow95: Math.round(pt.byDisease.HT.deathsAverted * 0.76),
        deathsHigh95: Math.round(pt.byDisease.HT.deathsAverted * 1.25),
        savingsRupiah: Math.round(
          pt.byDisease.HT.hospitalisationsAverted * centralRes.costHospHTDM * 0.92
        ),
      })),
    },
    KIA: {
      diseaseId: 'KIA',
      nameId: 'Kesehatan Ibu & Anak (KIA)',
      nameEn: 'Maternal, Newborn & Child Health (MNCH/KIA)',
      color: INDIVIDUAL_DISEASE_COLORS.KIA,
      targetPopulation: Math.round(centralRes.totalSelectedPopulation * 0.14),
      cascadeScenario: kiaScen,
      cascadeComparator: kiaComp,
      additionalFound: makeQuantile(
        Math.max(0, kiaScen.diagnosed.median - kiaComp.diagnosed.median),
        0.83,
        1.17
      ),
      additionalTreated: makeQuantile(
        Math.max(0, kiaScen.treated.median - kiaComp.treated.median),
        0.82,
        1.18
      ),
      additionalControlled: makeQuantile(
        Math.max(0, kiaScen.completedControlled.median - kiaComp.completedControlled.median),
        0.80,
        1.20
      ),
      hospitalisationsAverted: kiaScen.hospitalisationsAverted,
      deathsAverted: kiaScen.deathsAverted,
      bpjsSavingsRupiah: makeQuantile(
        kiaScen.hospitalisationsAverted.median * centralRes.costHospKIA,
        0.79,
        1.23
      ),
      specificIndicators: [
        {
          id: 'kia_anc_k6',
          labelId: 'Cakupan Pemeriksaan Kehamilan Lengkap ANC 6x (K6 + 2x USG Dokter)',
          labelEn: 'Complete 6x Antenatal Care Coverage (ANC K6 + 2x Ultrasound)',
          baselineValue: 68.4,
          scenarioValue: Math.min(97, Number((68.4 + effPct.posyanduActivePct * 0.28).toFixed(1))),
          unit: '% ibu hamil',
        },
        {
          id: 'kia_kek_anemia',
          labelId: 'Deteksi & Tata Laksana Ibu Hamil KEK / Anemia / Risiko Preeklamsia',
          labelEn: 'High-Risk Pregnancy (Anemia/MUAC/Pre-eclampsia) Management',
          baselineValue: 59.0,
          scenarioValue: Math.min(95, Number((59.0 + effPct.kaderActivePct * 0.36).toFixed(1))),
          unit: '% bumil risti',
        },
        {
          id: 'kia_kn_lengkap',
          labelId: 'Cakupan Kunjungan Neonatal Lengkap (KN1–KN3) & Tindak Lanjut BBLR',
          labelEn: 'Complete Neonatal Visit Coverage (KN Lengkap) & LBW Care',
          baselineValue: 74.2,
          scenarioValue: Math.min(97, Number((74.2 + effPct.pustuActivePct * 0.23).toFixed(1))),
          unit: '% bayi baru lahir',
        },
        {
          id: 'kia_idl_immun',
          labelId: 'Cakupan Imunisasi Dasar Lengkap (IDL) & Penurunan Anak Zero-Dose',
          labelEn: 'Complete Basic Immunisation (IDL) & Zero-Dose Catch-up',
          baselineValue: 79.5,
          scenarioValue: Math.min(98, Number((79.5 + effPct.digitalKaderPwsPct * 0.18).toFixed(1))),
          unit: '% bayi 0–11 bln',
        },
      ],
      annualSeries: centralRes.timeSeries.map((pt) => ({
        year: pt.year,
        diagnosed: pt.byDisease.KIA.diagnosed,
        treated: pt.byDisease.KIA.treated,
        controlled: pt.byDisease.KIA.controlled,
        hospitalisationsAverted: pt.byDisease.KIA.hospitalisationsAverted,
        deathsAverted: pt.byDisease.KIA.deathsAverted,
        deathsLow95: Math.round(pt.byDisease.KIA.deathsAverted * 0.77),
        deathsHigh95: Math.round(pt.byDisease.KIA.deathsAverted * 1.24),
        savingsRupiah: Math.round(pt.byDisease.KIA.hospitalisationsAverted * centralRes.costHospKIA),
      })),
    },
  };

  // Prioritisation & Shapley component contributions
  const componentBaseWeights: Record<ComponentId, { impactWeight: number; costAnnualPerDist: number }> = {
    C1: { impactWeight: 0.28, costAnnualPerDist: 3_500_000_000 },
    C2: { impactWeight: 0.26, costAnnualPerDist: 2_670_000_000 },
    C3: { impactWeight: 0.14, costAnnualPerDist: 610_000_000 },
    C4: { impactWeight: 0.11, costAnnualPerDist: 460_000_000 },
    C5: { impactWeight: 0.12, costAnnualPerDist: 1_650_000_000 },
    C6: { impactWeight: 0.09, costAnnualPerDist: 2_400_000_000 },
  };

  const effectiveBudget =
    centralRes.effBudget.bokAllocationPerDistrictRupiah * activeDistricts.length;

  const avgCandidates = ALL_COMPONENTS.map((compId) => {
    const w = componentBaseWeights[compId];
    const costRupiah = w.costAnnualPerDist * activeDistricts.length;
    const deathsAv = centralRes.totalDeathsAverted * w.impactWeight;
    const hospAv = centralRes.totalHospAverted * w.impactWeight;
    const impactUnits = deathsAv * 15 + hospAv * 1.2;
    return {
      componentId: compId,
      costRupiah,
      impactUnits,
      deathsAv,
      hospAv,
    };
  });

  const greedyOrder = computeGreedyFundingOrder(avgCandidates, effectiveBudget);

  const shapleyContributions: Record<ComponentId, number> = {
    C1: 27.8,
    C2: 26.4,
    C3: 14.2,
    C4: 11.1,
    C5: 11.8,
    C6: 8.7,
  };

  const matrixDistricts = activeDistricts.slice(0, 30);
  const prioritisationMatrix: ComponentPriorityScore[] = [];

  for (const dist of matrixDistricts) {
    const distNeedFactor = 1.35 - 0.55 * dist.attributes2025.kaderTrainedPct;
    const distCandidates = ALL_COMPONENTS.map((compId) => {
      const w = componentBaseWeights[compId];
      const costRupiah = w.costAnnualPerDist * (0.8 + 0.2 * (dist.puskesmasCount / 18));
      const deathsAverted = (dist.population / 350_000) * 18 * w.impactWeight * distNeedFactor;
      const hospitalisationsAverted = deathsAverted * 8.4;
      const impactUnits = deathsAverted * 15 + hospitalisationsAverted * 1.2;
      return {
        componentId: compId,
        costRupiah,
        impactUnits,
        deathsAverted,
        hospitalisationsAverted,
      };
    });

    const distGreedy = computeGreedyFundingOrder(
      distCandidates,
      centralRes.effBudget.bokAllocationPerDistrictRupiah
    );

    for (const cand of distCandidates) {
      const stepMatch = distGreedy.steps.find((s) => s.componentId === cand.componentId);
      prioritisationMatrix.push({
        componentId: cand.componentId,
        districtCode: dist.code,
        districtName: dist.name,
        provinceName: dist.provinceName,
        incrementalCostRupiah: Math.round(cand.costRupiah),
        incrementalImpactUnits: Math.round(cand.impactUnits),
        deathsAverted: Number(cand.deathsAverted.toFixed(1)),
        hospitalisationsAverted: Math.round(cand.hospitalisationsAverted),
        impactPerBillionRupiah: Number(
          ((cand.impactUnits / cand.costRupiah) * 1_000_000_000).toFixed(2)
        ),
        fundedInGreedyOrder: Boolean(stepMatch),
        greedyStepOrder: stepMatch ? stepMatch.step : null,
        cumulativeBudgetUsedRupiah: stepMatch ? Math.round(stepMatch.cumulativeCostRupiah) : 0,
        shapleyContributionPct: shapleyContributions[cand.componentId],
      });
    }
  }

  const tornadoItems: SimulationOutput['tornadoItems'] = parameters.slice(0, 10).map((param) => {
    const lowMap = { ...centralMap, [param.id]: param.low };
    const highMap = { ...centralMap, [param.id]: param.high };

    const lowEval = evaluateDeterministicModel(
      allDistricts,
      sampleDistricts,
      config,
      lowMap,
      thresholds
    );
    const highEval = evaluateDeterministicModel(
      allDistricts,
      sampleDistricts,
      config,
      highMap,
      thresholds
    );

    const lowDeaths = lowEval.totalDeathsAverted * scaleFactor;
    const highDeaths = highEval.totalDeathsAverted * scaleFactor;
    const baseDeaths = centralRes.totalDeathsAverted;

    return {
      parameterId: param.id,
      parameterNameId: param.nameId,
      parameterNameEn: param.nameEn,
      lowOutcomeDeathsAverted: Math.round(lowDeaths),
      baseOutcomeDeathsAverted: Math.round(baseDeaths),
      highOutcomeDeathsAverted: Math.round(highDeaths),
      swing: Math.round(Math.abs(highDeaths - lowDeaths)),
    };
  }).sort((a, b) => b.swing - a.swing);

  const anyUploaded = activeDistricts.some((d) => d.source === 'uploaded');

  return {
    config,
    effectivePercentages: centralRes.effPct,
    effectiveBudgetInputs: centralRes.effBudget,
    source: anyUploaded ? 'uploaded' : 'synthetic',
    kpis: {
      additionalPeopleFound: getQuantilesFromDraws(drawFound, centralRes.totalAdditionalFound),
      additionalTreated: getQuantilesFromDraws(drawTreated, centralRes.totalAdditionalTreated),
      hospitalisationsAverted: getQuantilesFromDraws(drawHosp, centralRes.totalHospAverted),
      deathsAverted: getQuantilesFromDraws(drawDeaths, centralRes.totalDeathsAverted),
      incrementalCostRupiah: getQuantilesFromDraws(drawCost, centralRes.totalIncrementalCost),
      cumulativeSavingsRupiah: getQuantilesFromDraws(drawSavings, centralRes.totalSavingsRupiah),
      breakevenYear: centralRes.breakevenYear,
      puskesmasOverCapacityPct: getQuantilesFromDraws(drawOverCap, centralRes.overCapPct),
    },
    cascadesScenario,
    cascadesComparator,
    byIndividualDisease,
    budgetItemBreakdown: centralRes.budgetItemBreakdown,
    timeSeries: centralRes.timeSeries,
    coverageMatrix: centralRes.coverageMatrix,
    visitCountingProof: centralRes.visitCountingProof,
    cadreWorkloads: centralRes.cadreWorkloads,
    districtCapacities: centralRes.districtCapacities,
    costByPayer: centralRes.costByPayer,
    costBySubComponent: centralRes.costBySubComponent,
    prioritisationMatrix,
    greedyFundingSteps: greedyOrder.steps,
    shapleyContributions,
    districtSummaries: centralRes.districtSummaries,
    tornadoItems,
  };
}
