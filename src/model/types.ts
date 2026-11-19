export type Language = 'id' | 'en';

export type HealthAreaId = 'TB' | 'HTDM' | 'KIA';

export type IndividualDiseaseId = 'TB' | 'DM' | 'HT' | 'KIA';

export type LifeStageId =
  | 'ibu_hamil' // Ibu hamil & nifas
  | 'anak_dini' // Anak usia dini (0–6)
  | 'remaja'    // Usia sekolah & remaja (7–17)
  | 'dewasa'    // Dewasa (18–59)
  | 'lansia';   // Lansia (60+)

export type PlatformId =
  | 'kunjungan_kader' // Kunjungan rumah kader
  | 'posyandu'        // Posyandu
  | 'pustu'           // Pustu
  | 'puskesmas'       // Puskesmas
  | 'ckg';            // CKG (Cek Kesehatan Gratis)

export type ComponentId = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';

export type SubComponentId =
  | 'C1_launch'
  | 'C1_clusters'
  | 'C1_all_ages'
  | 'C1_funding_kader'
  | 'C2_train_kader'
  | 'C2_add_checks'
  | 'C2_supplies'
  | 'C3_kader_kita'
  | 'C3_lam_pws'
  | 'C4_supervision'
  | 'C5_ckg'
  | 'C6_hiring';

export type AttributeId =
  | 'activeKaderPerHH'
  | 'kaderTrainedPct'
  | 'posyanduSessionsHeld'
  | 'pustuStaffedPct'
  | 'stockAvailabilityPct'
  | 'digitalToolUsePct'
  | 'referralTrackingPct'
  | 'supervisionFreqPerYear'
  | 'healthWorkersRatio';

export type CadreId = 'kader' | 'bidan' | 'perawat' | 'dokter' | 'analis_lab';

export type PayerId = 'Kemenkes' | 'Provinsi_KabKota' | 'Desa' | 'BPJS';

export type CascadeStageId =
  | 'screened'
  | 'positiveCheck'
  | 'referred'
  | 'referralCompleted'
  | 'diagnosed'
  | 'treated'
  | 'completedControlled';

export type ModelModuleId =
  | 'Kunjungan & pemeriksaan'
  | 'Layanan lanjutan'
  | 'Model TB'
  | 'Model HT-DM'
  | 'LiST/KIA'
  | 'Waktu kerja'
  | 'Biaya'
  | 'Validasi';

export type DataAvailabilityStatus = 'Tersedia' | 'Tersedia sebagian' | 'Tidak tersedia';

export type ParameterSourceType = 'data' | 'published' | 'expert_judgment';

export interface QuantileEstimate {
  median: number;
  low95: number;
  high95: number;
}

export interface ModelParameter {
  id: string;
  nameId: string;
  nameEn: string;
  category: 'odds_ratio' | 'baseline_prob' | 'time_minutes' | 'cost_rupiah' | 'disease_outcome';
  healthArea?: HealthAreaId | 'ALL';
  attributeId?: AttributeId;
  stage?: CascadeStageId;
  isRequiredAttribute?: boolean;
  low: number;
  central: number;
  high: number;
  unit: string;
  source: string;
  type: ParameterSourceType;
  dataStatus: DataAvailabilityStatus;
  linkedIndicatorIds: string[];
}

export interface CheckDefinition {
  id: string;
  nameId: string;
  nameEn: string;
  feedsModel: HealthAreaId | 'none';
  addedByILP: boolean;
  minutesPerCheck: number;
  supplyCostRupiah: number;
  cadre: CadreId;
  applicableCells: {
    lifeStage: LifeStageId;
    platform: PlatformId;
  }[];
}

export interface SubComponentDef {
  id: SubComponentId;
  componentId: ComponentId;
  nameId: string;
  nameEn: string;
  fixedCostPerDistrictRupiah: number;
  payerShares: Record<PayerId, number>;
  attributeEffects: Partial<Record<AttributeId, number>>;
}

export interface ComponentDef {
  id: ComponentId;
  code: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  subComponents: SubComponentDef[];
}

export interface DistrictBaseline {
  id: string;
  code: string;
  name: string;
  provinceCode: string;
  provinceName: string;
  population: number;
  puskesmasCount: number;
  pustuCount: number;
  posyanduCount: number;
  bok2025Rupiah: number;
  lifeStageShares: Record<LifeStageId, number>;
  attributes2025: Record<AttributeId, number>;
  verticalAttributes: Record<AttributeId, number>;
  baselineStepProbs: Record<HealthAreaId, Record<CascadeStageId, number>>;
  staffCounts: Record<CadreId, number>;
  baselineStaffUtilization: Record<CadreId, number>;
  source: 'synthetic' | 'uploaded';
}

export type UseCaseMode = 'investment' | 'prioritisation';
export type ComparatorMode = 'vertical' | 'current_ilp';
export type FidelityPreset = 'low' | 'moderate' | 'high' | 'custom';

/**
 * Detailed percentage targets (0..100%) for active ILP operational components
 */
export interface DetailedComponentPercentages {
  posyanduActivePct: number;       // % Posyandu Siklus Hidup Aktif (0-100%)
  pustuActivePct: number;          // % Pustu Aktif Terisi Nakes & Kader (0-100%)
  kaderActivePct: number;          // % Kader Aktif Kunjungan Rumah (0-100%)
  kaderTrainedPct: number;         // % Kader Tersertifikasi Purwa/Madya/Utama (0-100%)
  stockAvailabilityPct: number;    // % Ketersediaan Stik GDS/Hb, TCM & Obat (0-100%)
  digitalKaderPwsPct: number;      // % Adopsi Kader Kita & Dashboard PWS (0-100%)
  referralSupervisionPct: number;  // % Pelacakan Rujukan & Supervisi Rutin (0-100%)
  ckgCoveragePct: number;          // % Target Cakupan CKG Tahunan (0-100%)
  nakesFulfillmentPct: number;     // % Pemenuhan Nakes Standar ABK-Kes (0-100%)
}

/**
 * Detailed budget & unit cost levers
 */
export interface DetailedBudgetInputs {
  kaderIncentiveMonthlyRupiah: number;     // Insentif kader per bulan (Rp/kader/bln, mis. Rp 250.000)
  bokAllocationPerDistrictRupiah: number;  // Dana BOK ILP per Kab/Kota per tahun (Rp)
  danaDesaPerPosyanduAnnualRupiah: number; // Dukungan Dana Desa per Posyandu per tahun (Rp)
  bmhpSupplyCoveragePct: number;           // Pemenuhan anggaran BMHP & Stik e-Katalog (%)
  ckgPerParticipantRupiah: number;         // Biaya paket BMHP CKG per peserta (Rp)
  trainingAndSupervisionPerDistrictRupiah: number; // Anggaran pelatihan kader & supervisi per kab/kota/thn
}

export interface ScenarioConfig {
  id: string;
  name: string;
  useCase: UseCaseMode;
  withStaffLimits: boolean;
  geographyLevel: 'national' | 'province' | 'district';
  selectedProvince: string;
  selectedDistrict: string;
  comparator: ComparatorMode;
  fidelity: FidelityPreset;
  activeComponents: Record<ComponentId, boolean>;
  detailedPercentages?: DetailedComponentPercentages;
  budgetInputs?: DetailedBudgetInputs;
  horizonYear: number;
  districtBudgetRupiah: number;
}

export interface CascadeCounts {
  screened: QuantileEstimate;
  positiveCheck: QuantileEstimate;
  referred: QuantileEstimate;
  referralCompleted: QuantileEstimate;
  diagnosed: QuantileEstimate;
  treated: QuantileEstimate;
  completedControlled: QuantileEstimate;
  hospitalisationsAverted: QuantileEstimate;
  deathsAverted: QuantileEstimate;
}

export interface IndividualDiseaseOutcome {
  diseaseId: IndividualDiseaseId;
  nameId: string;
  nameEn: string;
  color: string;
  targetPopulation: number;
  cascadeScenario: CascadeCounts;
  cascadeComparator: CascadeCounts;
  additionalFound: QuantileEstimate;
  additionalTreated: QuantileEstimate;
  additionalControlled: QuantileEstimate;
  hospitalisationsAverted: QuantileEstimate;
  deathsAverted: QuantileEstimate;
  bpjsSavingsRupiah: QuantileEstimate;
  specificIndicators: {
    id: string;
    labelId: string;
    labelEn: string;
    baselineValue: number;
    scenarioValue: number;
    unit: string;
  }[];
  annualSeries: {
    year: number;
    diagnosed: number;
    treated: number;
    controlled: number;
    hospitalisationsAverted: number;
    deathsAverted: number;
    deathsLow95: number;
    deathsHigh95: number;
    savingsRupiah: number;
  }[];
}

export interface BudgetItemDetail {
  id: string;
  categoryCode: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
  primaryPayer: PayerId;
  annualCostRupiah: number;
  cumulativeCostRupiah: number;
  shareOfTotalPct: number;
  unitFormula: string;
}

export interface AnnualTimePoint {
  year: number;
  incrementalPeopleFound: QuantileEstimate;
  incrementalTreated: QuantileEstimate;
  hospitalisationsAverted: QuantileEstimate;
  deathsAverted: QuantileEstimate;
  incrementalCostRupiah: QuantileEstimate;
  savingsRupiah: QuantileEstimate;
  cumulativeCostRupiah: QuantileEstimate;
  cumulativeSavingsRupiah: QuantileEstimate;
  byHealthArea: Record<HealthAreaId, {
    diagnosed: QuantileEstimate;
    treated: QuantileEstimate;
    completedControlled: QuantileEstimate;
    hospitalisationsAverted: QuantileEstimate;
    deathsAverted: QuantileEstimate;
  }>;
  byDisease: Record<IndividualDiseaseId, {
    diagnosed: number;
    treated: number;
    controlled: number;
    hospitalisationsAverted: number;
    deathsAverted: number;
  }>;
}

export interface CadreWorkloadResult {
  cadre: CadreId;
  baselineHours: number;
  savedByIntegrationHours: number;
  addedByNewVisitsHours: number;
  addedByNewChecksHours: number;
  addedByFollowUpHours: number;
  totalNeededHours: number;
  availableHours: number;
  extraStaffHired: number;
  utilizationPct: number;
}

export interface DistrictCapacityStatus {
  districtCode: string;
  districtName: string;
  provinceName: string;
  puskesmasCount: number;
  requiredHoursPerPuskesmas: number;
  availableHoursPerPuskesmas: number;
  utilizationPct: number;
  isOverCapacity: boolean;
  referralReductionFactor: number;
}

export interface ComponentPriorityScore {
  componentId: ComponentId;
  districtCode: string;
  districtName: string;
  provinceName: string;
  incrementalCostRupiah: number;
  incrementalImpactUnits: number;
  deathsAverted: number;
  hospitalisationsAverted: number;
  impactPerBillionRupiah: number;
  fundedInGreedyOrder: boolean;
  greedyStepOrder: number | null;
  cumulativeBudgetUsedRupiah: number;
  shapleyContributionPct: number;
}

export interface SimulationOutput {
  config: ScenarioConfig;
  effectivePercentages: DetailedComponentPercentages;
  effectiveBudgetInputs: DetailedBudgetInputs;
  source: 'synthetic' | 'uploaded' | 'precomputed';
  kpis: {
    additionalPeopleFound: QuantileEstimate;
    additionalTreated: QuantileEstimate;
    hospitalisationsAverted: QuantileEstimate;
    deathsAverted: QuantileEstimate;
    incrementalCostRupiah: QuantileEstimate;
    cumulativeSavingsRupiah: QuantileEstimate;
    breakevenYear: number | null;
    puskesmasOverCapacityPct: QuantileEstimate;
  };
  cascadesScenario: Record<HealthAreaId, CascadeCounts>;
  cascadesComparator: Record<HealthAreaId, CascadeCounts>;
  byIndividualDisease: Record<IndividualDiseaseId, IndividualDiseaseOutcome>;
  budgetItemBreakdown: BudgetItemDetail[];
  timeSeries: AnnualTimePoint[];
  coverageMatrix: Record<LifeStageId, Record<PlatformId, {
    peopleSeen: number;
    uniqueVisits: number;
    separateCascadeVisitsIfUncounted: number;
    checksPerformed: number;
  }>>;
  visitCountingProof: {
    integratedUniqueVisits: number;
    naiveSumAcrossConditions: number;
    kaderHoursIntegrated: number;
    kaderHoursNaiveSeparate: number;
    hoursSavedByIntegration: number;
  };
  cadreWorkloads: CadreWorkloadResult[];
  districtCapacities: DistrictCapacityStatus[];
  costByPayer: Record<PayerId, number>;
  costBySubComponent: Record<SubComponentId, number>;
  prioritisationMatrix: ComponentPriorityScore[];
  greedyFundingSteps: {
    step: number;
    componentId: ComponentId;
    costRupiah: number;
    cumulativeCostRupiah: number;
    cumulativeImpact: number;
    budgetRemainingRupiah: number;
  }[];
  shapleyContributions: Record<ComponentId, number>;
  districtSummaries: {
    districtCode: string;
    districtName: string;
    provinceName: string;
    additionalFound: number;
    additionalTreated: number;
    hospitalisationsAverted: number;
    deathsAverted: number;
    incrementalCostRupiah: number;
    puskesmasOverCapacityPct: number;
    impactPerBillionRupiah: number;
  }[];
  tornadoItems: {
    parameterId: string;
    parameterNameId: string;
    parameterNameEn: string;
    lowOutcomeDeathsAverted: number;
    baseOutcomeDeathsAverted: number;
    highOutcomeDeathsAverted: number;
    swing: number;
  }[];
}
