import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Coins,
  Percent,
  Play,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  ComparatorMode,
  ComponentId,
  DetailedBudgetInputs,
  DetailedComponentPercentages,
  DistrictBaseline,
  FidelityPreset,
  Language,
  ScenarioConfig,
  SimulationOutput,
  UseCaseMode,
} from '../model/types';
import {
  DEFAULT_BUDGET_INPUTS,
  DEFAULT_PERCENTAGES_BY_FIDELITY,
  resolveEffectiveBudgetInputs,
  resolveEffectivePercentages,
} from '../model/engine';
import { ILP_COMPONENTS } from '../data/parameters';
import { INDONESIAN_PROVINCES } from '../data/districts';
import { t } from '../i18n';
import { formatNumber, formatRupiah } from '../utils/format';

interface ScenarioSidebarProps {
  config: ScenarioConfig;
  currentOutput: SimulationOutput;
  districts: DistrictBaseline[];
  lang: Language;
  savedScenarios: SimulationOutput[];
  onChangeConfig: (updater: (prev: ScenarioConfig) => ScenarioConfig) => void;
  onRunScenario: () => void;
  onSaveScenario: () => void;
  onRemoveSavedScenario: (id: string) => void;
  onClearSavedScenarios: () => void;
}

export const ScenarioSidebar: React.FC<ScenarioSidebarProps> = ({
  config,
  currentOutput,
  districts,
  lang,
  savedScenarios,
  onChangeConfig,
  onRunScenario,
  onSaveScenario,
  onRemoveSavedScenario,
  onClearSavedScenarios,
}) => {
  const dict = t(lang);
  const [districtSearch, setDistrictSearch] = useState('');
  const [showDetailedSliders, setShowDetailedSliders] = useState(true);
  const [showBudgetDetails, setShowBudgetDetails] = useState(true);

  const effPct = resolveEffectivePercentages(config);
  const effBudget = resolveEffectiveBudgetInputs(config);

  const filteredDistricts = useMemo(() => {
    const byProv =
      config.selectedProvince !== 'ALL'
        ? districts.filter((d) => d.provinceName === config.selectedProvince)
        : districts;

    if (!districtSearch.trim()) return byProv;
    const q = districtSearch.toLowerCase();
    return byProv.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.provinceName.toLowerCase().includes(q)
    );
  }, [districts, config.selectedProvince, districtSearch]);

  const handleUseCaseChange = (useCase: UseCaseMode) => {
    onChangeConfig((prev) => ({
      ...prev,
      useCase,
      withStaffLimits: useCase === 'prioritisation',
    }));
  };

  const handleFidelityChange = (fidelity: FidelityPreset) => {
    onChangeConfig((prev) => ({
      ...prev,
      fidelity,
      activeComponents:
        fidelity === 'custom'
          ? prev.activeComponents
          : { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
      detailedPercentages:
        fidelity === 'low' || fidelity === 'moderate' || fidelity === 'high'
          ? { ...DEFAULT_PERCENTAGES_BY_FIDELITY[fidelity] }
          : prev.detailedPercentages || { ...DEFAULT_PERCENTAGES_BY_FIDELITY.moderate },
    }));
  };

  const handleToggleComponent = (compId: ComponentId) => {
    onChangeConfig((prev) => {
      const nextActive = !prev.activeComponents[compId];
      const currPct = resolveEffectivePercentages(prev);
      const nextPct = { ...currPct };

      if (compId === 'C1') {
        nextPct.posyanduActivePct = nextActive ? 85 : 35;
        nextPct.pustuActivePct = nextActive ? 80 : 35;
        nextPct.kaderActivePct = nextActive ? 85 : 38;
      } else if (compId === 'C2') {
        nextPct.kaderTrainedPct = nextActive ? 82 : 25;
        nextPct.stockAvailabilityPct = nextActive ? 88 : 45;
      } else if (compId === 'C3') {
        nextPct.digitalKaderPwsPct = nextActive ? 80 : 20;
      } else if (compId === 'C4') {
        nextPct.referralSupervisionPct = nextActive ? 82 : 30;
      } else if (compId === 'C5') {
        nextPct.ckgCoveragePct = nextActive ? 78 : 10;
      } else if (compId === 'C6') {
        nextPct.nakesFulfillmentPct = nextActive ? 88 : 50;
      }

      return {
        ...prev,
        fidelity: 'custom',
        activeComponents: {
          ...prev.activeComponents,
          [compId]: nextActive,
        },
        detailedPercentages: nextPct,
      };
    });
  };

  const handlePctSliderChange = (
    field: keyof DetailedComponentPercentages,
    val: number
  ) => {
    onChangeConfig((prev) => {
      const basePct = resolveEffectivePercentages(prev);
      return {
        ...prev,
        fidelity: 'custom',
        detailedPercentages: {
          ...basePct,
          [field]: Math.max(0, Math.min(100, val)),
        },
      };
    });
  };

  const handleBudgetInputChange = (
    field: keyof DetailedBudgetInputs,
    val: number
  ) => {
    onChangeConfig((prev) => {
      const baseB = resolveEffectiveBudgetInputs(prev);
      const updatedB = {
        ...baseB,
        [field]: Math.max(0, val),
      };
      return {
        ...prev,
        districtBudgetRupiah:
          field === 'bokAllocationPerDistrictRupiah'
            ? Math.max(500_000_000, val)
            : prev.districtBudgetRupiah,
        budgetInputs: updatedB,
      };
    });
  };

  const percentageSliders: {
    key: keyof DetailedComponentPercentages;
    code: string;
    labelId: string;
    labelEn: string;
  }[] = [
    {
      key: 'posyanduActivePct',
      code: 'C1',
      labelId: '% Posyandu Siklus Hidup Aktif',
      labelEn: '% All-Age Posyandu Active',
    },
    {
      key: 'pustuActivePct',
      code: 'C1',
      labelId: '% Pustu Aktif (Bidan, Perawat & 2 Kader)',
      labelEn: '% Pustu Staffed & Active',
    },
    {
      key: 'kaderActivePct',
      code: 'C1',
      labelId: '% Kader Aktif Kunjungan Rumah',
      labelEn: '% Kader Active in Home Visits',
    },
    {
      key: 'kaderTrainedPct',
      code: 'C2',
      labelId: '% Kader Tersertifikasi (Purwa/Madya/Utama)',
      labelEn: '% Kader Certified (25 Skills)',
    },
    {
      key: 'stockAvailabilityPct',
      code: 'C2',
      labelId: '% Ketersediaan Stik GDS/Hb, TCM & Obat',
      labelEn: '% Test Strips, TCM & Drug Stock',
    },
    {
      key: 'digitalKaderPwsPct',
      code: 'C3',
      labelId: '% Adopsi Kader Kita & Dashboard PWS',
      labelEn: '% Kader Kita & PWS Digital Use',
    },
    {
      key: 'referralSupervisionPct',
      code: 'C4',
      labelId: '% Pelacakan Rujukan & Supervisi Rutin',
      labelEn: '% Referral Tracking & Supervision',
    },
    {
      key: 'ckgCoveragePct',
      code: 'C5',
      labelId: '% Target Cakupan CKG (Cek Kesehatan Gratis)',
      labelEn: '% Free Annual Check (CKG) Coverage',
    },
    {
      key: 'nakesFulfillmentPct',
      code: 'C6',
      labelId: '% Pemenuhan Nakes Standar ABK-Kes',
      labelEn: '% Health Worker ABK-Kes Fulfillment',
    },
  ];

  return (
    <aside className="w-full lg:w-88 xl:w-96 shrink-0 bg-white border-r border-slate-200 flex flex-col">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-bold text-slate-900">{dict.sidebarTitle}</h2>
        </div>
        <button
          type="button"
          onClick={() =>
            onChangeConfig(() => ({
              id: 'default',
              name: lang === 'id' ? 'ILP Fidelitas Tinggi' : 'ILP High Fidelity',
              useCase: 'investment',
              withStaffLimits: false,
              geographyLevel: 'national',
              selectedProvince: 'ALL',
              selectedDistrict: 'ALL',
              comparator: 'current_ilp',
              fidelity: 'high',
              activeComponents: { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
              detailedPercentages: { ...DEFAULT_PERCENTAGES_BY_FIDELITY.high },
              budgetInputs: { ...DEFAULT_BUDGET_INPUTS },
              horizonYear: 2035,
              districtBudgetRupiah: 6_500_000_000,
            }))
          }
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          title="Reset"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="p-4 space-y-5 overflow-y-auto flex-1">
        {/* 1. Use Case: Kasus Investasi | Prioritisasi */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            {dict.useCaseLabel}
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleUseCaseChange('investment')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                config.useCase === 'investment'
                  ? 'bg-white text-teal-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dict.useCaseInvestment}
            </button>
            <button
              type="button"
              onClick={() => handleUseCaseChange('prioritisation')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                config.useCase === 'prioritisation'
                  ? 'bg-white text-teal-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dict.useCasePrioritisation}
            </button>
          </div>

          <div className="pt-1.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <input
                type="checkbox"
                checked={config.withStaffLimits}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    withStaffLimits: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <div className="space-y-0.5">
                <span className="block text-xs font-medium text-slate-800">
                  {dict.staffLimitToggle}
                </span>
                <span className="block text-[11px] text-slate-500 leading-tight">
                  {config.withStaffLimits ? dict.staffLimitOnDesc : dict.staffLimitOffDesc}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* 2. Geography: Nasional -> Provinsi -> Kab/Kota */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            {dict.geographyLabel}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['national', 'province', 'district'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    geographyLevel: lvl,
                    selectedProvince:
                      lvl === 'national'
                        ? 'ALL'
                        : prev.selectedProvince === 'ALL'
                          ? INDONESIAN_PROVINCES[0].name
                          : prev.selectedProvince,
                    selectedDistrict:
                      lvl === 'district'
                        ? filteredDistricts[0]?.code || districts[0].code
                        : 'ALL',
                  }))
                }
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.geographyLevel === lvl
                    ? 'bg-white text-teal-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'national'
                  ? lang === 'id'
                    ? 'Nasional'
                    : 'National'
                  : lvl === 'province'
                    ? dict.geoProvince
                    : 'Kab/Kota'}
              </button>
            ))}
          </div>

          {config.geographyLevel !== 'national' && (
            <div className="space-y-2 pt-1">
              <select
                value={config.selectedProvince}
                onChange={(e) => {
                  const provName = e.target.value;
                  const firstDist = districts.find((d) => d.provinceName === provName);
                  onChangeConfig((prev) => ({
                    ...prev,
                    selectedProvince: provName,
                    selectedDistrict:
                      prev.geographyLevel === 'district' && firstDist
                        ? firstDist.code
                        : 'ALL',
                  }));
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-teal-600"
              >
                <option value="ALL">
                  {lang === 'id' ? 'Semua 38 Provinsi' : 'All 38 Provinces'}
                </option>
                {INDONESIAN_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>
                    {p.code} – {p.name} ({p.districtCount} Kab/Kota)
                  </option>
                ))}
              </select>

              {config.geographyLevel === 'district' && (
                <div className="space-y-1.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={districtSearch}
                      onChange={(e) => setDistrictSearch(e.target.value)}
                      placeholder={dict.searchDistrictPlaceholder}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                  <select
                    value={config.selectedDistrict}
                    onChange={(e) => {
                      const code = e.target.value;
                      const match = districts.find((d) => d.code === code);
                      onChangeConfig((prev) => ({
                        ...prev,
                        selectedDistrict: code,
                        districtBudgetRupiah: match
                          ? match.bok2025Rupiah
                          : prev.districtBudgetRupiah,
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-teal-600"
                  >
                    {filteredDistricts.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Comparator */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            {dict.comparatorLabel}
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                { id: 'current_ilp', label: dict.compCurrentILP },
                { id: 'vertical', label: dict.compVertical },
              ] as { id: ComparatorMode; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, comparator: item.id }))
                }
                className={`px-3 py-2 text-xs text-left rounded-lg border transition-colors ${
                  config.comparator === item.id
                    ? 'bg-teal-50/70 border-teal-700 text-teal-950 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Scenario Fidelity Presets + Component Toggles */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            {dict.scenarioFidelityLabel}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'low', label: dict.fidelityLow },
                { id: 'moderate', label: dict.fidelityModerate },
                { id: 'high', label: dict.fidelityHigh },
                { id: 'custom', label: dict.fidelityCustom },
              ] as { id: FidelityPreset; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFidelityChange(f.id)}
                className={`px-2.5 py-1.5 text-xs rounded-lg border text-left transition-colors truncate ${
                  config.fidelity === f.id
                    ? 'bg-teal-700 border-teal-700 text-white font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="pt-1.5 space-y-1">
            <span className="block text-[11px] font-semibold text-slate-600">
              {dict.componentsToggleLabel}
            </span>
            <div className="grid grid-cols-2 gap-1">
              {ILP_COMPONENTS.map((comp) => {
                const active = config.activeComponents[comp.id];
                return (
                  <label
                    key={comp.id}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-teal-50/60 border-teal-300 text-slate-900 font-medium'
                        : 'bg-white border-slate-200 text-slate-400'
                    }`}
                    title={lang === 'id' ? comp.nameId : comp.nameEn}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => handleToggleComponent(comp.id)}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span className="truncate">
                      <strong className="font-mono">{comp.code}</strong>:{' '}
                      {(lang === 'id' ? comp.nameId : comp.nameEn).slice(0, 18)}…
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5. NEW: Detailed Active Component Percentage Sliders (0% - 100%) */}
        <div className="rounded-xl border border-teal-200 bg-teal-50/30 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowDetailedSliders((p) => !p)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-950">
              <Percent className="w-3.5 h-3.5 text-teal-700" />
              <span>
                {lang === 'id'
                  ? 'Detail % Komponen Aktif ILP (0–100%)'
                  : 'Detailed % Active ILP Components'}
              </span>
            </div>
            {showDetailedSliders ? (
              <ChevronUp className="w-4 h-4 text-teal-700" />
            ) : (
              <ChevronDown className="w-4 h-4 text-teal-700" />
            )}
          </button>

          {showDetailedSliders && (
            <div className="space-y-2.5 pt-1">
              {percentageSliders.map((item) => {
                const val = effPct[item.key];
                return (
                  <div key={item.key} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-700 font-medium truncate pr-2">
                        <strong className="font-mono text-teal-800">{item.code}</strong>{' '}
                        {lang === 'id' ? item.labelId : item.labelEn}
                      </span>
                      <span className="font-mono font-bold text-teal-900 tabular-nums shrink-0">
                        {val}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      onChange={(e) =>
                        handlePctSliderChange(item.key, Number(e.target.value))
                      }
                      className="w-full h-1.5 accent-teal-700 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 6. NEW: Detailed Budget & Unit Cost Levers (Insentif Kader, Dana BOK, Dana Desa, BMHP, CKG) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
          <button
            type="button"
            onClick={() => setShowBudgetDetails((p) => !p)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {lang === 'id'
                  ? 'Rincian Anggaran, Insentif Kader & BOK'
                  : 'Budget Levers, Kader Incentives & BOK'}
              </span>
            </div>
            {showBudgetDetails ? (
              <ChevronUp className="w-4 h-4 text-slate-600" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {showBudgetDetails && (
            <div className="space-y-3 pt-1 text-xs">
              {/* Insentif Kader per Bulan */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    {lang === 'id' ? 'Insentif Kader / Bulan' : 'Kader Monthly Incentive'}
                  </span>
                  <span className="font-mono font-bold text-teal-800 tabular-nums">
                    Rp {formatNumber(effBudget.kaderIncentiveMonthlyRupiah, lang)}/bln
                  </span>
                </div>
                <input
                  type="range"
                  min={50_000}
                  max={750_000}
                  step={25_000}
                  value={effBudget.kaderIncentiveMonthlyRupiah}
                  onChange={(e) =>
                    handleBudgetInputChange(
                      'kaderIncentiveMonthlyRupiah',
                      Number(e.target.value)
                    )
                  }
                  className="w-full h-1.5 accent-teal-700 cursor-pointer"
                />
              </div>

              {/* Dana BOK per Kab/Kota per Tahun */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    {lang === 'id' ? 'Dana BOK / Kab-Kota / Thn' : 'Annual District BOK Grant'}
                  </span>
                  <span className="font-mono font-bold text-teal-800 tabular-nums">
                    {formatRupiah(effBudget.bokAllocationPerDistrictRupiah, lang)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1_500_000_000}
                  max={20_000_000_000}
                  step={500_000_000}
                  value={effBudget.bokAllocationPerDistrictRupiah}
                  onChange={(e) =>
                    handleBudgetInputChange(
                      'bokAllocationPerDistrictRupiah',
                      Number(e.target.value)
                    )
                  }
                  className="w-full h-1.5 accent-teal-700 cursor-pointer"
                />
              </div>

              {/* Dana Desa Operasional per Posyandu per Tahun */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    {lang === 'id' ? 'Dana Desa / Posyandu / Thn' : 'Village Fund / Posyandu / Yr'}
                  </span>
                  <span className="font-mono font-bold text-teal-800 tabular-nums">
                    {formatRupiah(effBudget.danaDesaPerPosyanduAnnualRupiah, lang)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3_000_000}
                  max={35_000_000}
                  step={1_000_000}
                  value={effBudget.danaDesaPerPosyanduAnnualRupiah}
                  onChange={(e) =>
                    handleBudgetInputChange(
                      'danaDesaPerPosyanduAnnualRupiah',
                      Number(e.target.value)
                    )
                  }
                  className="w-full h-1.5 accent-teal-700 cursor-pointer"
                />
              </div>

              {/* Biaya Paket BMHP CKG per Peserta */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    {lang === 'id' ? 'Biaya BMHP CKG / Peserta' : 'CKG Kit Cost / Participant'}
                  </span>
                  <span className="font-mono font-bold text-teal-800 tabular-nums">
                    Rp {formatNumber(effBudget.ckgPerParticipantRupiah, lang)}
                  </span>
                </div>
                <input
                  type="range"
                  min={20_000}
                  max={150_000}
                  step={5_000}
                  value={effBudget.ckgPerParticipantRupiah}
                  onChange={(e) =>
                    handleBudgetInputChange(
                      'ckgPerParticipantRupiah',
                      Number(e.target.value)
                    )
                  }
                  className="w-full h-1.5 accent-teal-700 cursor-pointer"
                />
              </div>

              {/* Live Itemized Budget Summary Box */}
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-900 border-b border-slate-100 pb-1">
                  <span>
                    {lang === 'id'
                      ? `Total Anggaran (${2025}–${config.horizonYear})`
                      : `Total Budget (${2025}–${config.horizonYear})`}
                  </span>
                  <span className="font-mono text-teal-800 tabular-nums">
                    {formatRupiah(currentOutput.kpis.incrementalCostRupiah.median, lang)}
                  </span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                  {currentOutput.budgetItemBreakdown.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-[10px] text-slate-600"
                    >
                      <span className="truncate pr-2" title={item.nameId}>
                        • {lang === 'id' ? item.nameId : item.nameEn}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                        {formatRupiah(item.cumulativeCostRupiah, lang)} ({item.shareOfTotalPct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. Horizon Slider 2025-2035 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label className="font-semibold text-slate-700">
              {dict.horizonLabel}
            </label>
            <span className="font-mono font-bold text-teal-800 tabular-nums">
              2025 – {config.horizonYear} ({config.horizonYear - 2025 + 1}{' '}
              {lang === 'id' ? 'thn' : 'yrs'})
            </span>
          </div>
          <input
            type="range"
            min={2026}
            max={2035}
            step={1}
            value={config.horizonYear}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                horizonYear: Number(e.target.value),
              }))
            }
            className="w-full accent-teal-700 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
            <span>2026</span>
            <span>2030</span>
            <span>2035</span>
          </div>
        </div>

        {/* Action Buttons: Jalankan & Simpan Skenario */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onRunScenario}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{dict.runModelBtn} (200 LHS Draws)</span>
          </button>

          <button
            type="button"
            onClick={onSaveScenario}
            disabled={savedScenarios.length >= 4}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>
              {savedScenarios.length >= 4
                ? dict.maxScenariosReached
                : `${dict.saveScenarioBtn} (${savedScenarios.length}/4)`}
            </span>
          </button>
        </div>

        {/* Saved Scenarios List */}
        {savedScenarios.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'id' ? 'Skenario Tersimpan' : 'Saved Scenarios'} (
                {savedScenarios.length}/4)
              </span>
              <button
                type="button"
                onClick={onClearSavedScenarios}
                className="text-[11px] text-rose-700 hover:underline"
              >
                {dict.clearScenariosBtn}
              </button>
            </div>
            <div className="space-y-1.5">
              {savedScenarios.map((s) => (
                <div
                  key={s.config.id}
                  className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <div className="truncate pr-2">
                    <div className="font-medium text-slate-800 truncate">
                      {s.config.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {formatRupiah(s.kpis.incrementalCostRupiah.median, lang)} ·{' '}
                      {Math.round(s.kpis.deathsAverted.median).toLocaleString()}{' '}
                      {dict.common.unitLives}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveSavedScenario(s.config.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
