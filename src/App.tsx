/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Globe,
  MessageSquarePlus,
} from 'lucide-react';
import { SYNTHETIC_DISTRICTS } from './data/districts';
import {
  INITIAL_METADATA_CATALOGUE,
  MetadataIndicator,
  MODEL_MODULES,
} from './data/metadata';
import { INITIAL_PARAMETERS } from './data/parameters';
import { runSimulation } from './model/engine';
import {
  DistrictBaseline,
  IndividualDiseaseId,
  Language,
  ModelModuleId,
  ModelParameter,
  ScenarioConfig,
  SimulationOutput,
} from './model/types';
import { t } from './i18n';
import { ScenarioSidebar } from './components/ScenarioSidebar';
import { SummaryTab } from './components/tabs/SummaryTab';
import { HealthImpactTab } from './components/tabs/HealthImpactTab';
import { VisitsChecksTab } from './components/tabs/VisitsChecksTab';
import { WorkloadCapacityTab } from './components/tabs/WorkloadCapacityTab';
import { CostBreakevenTab } from './components/tabs/CostBreakevenTab';
import { PrioritisationTab } from './components/tabs/PrioritisationTab';
import { MapTab } from './components/tabs/MapTab';
import { AssumptionsTab } from './components/tabs/AssumptionsTab';
import { DataMetadataTab } from './components/tabs/DataMetadataTab';
import { AboutModelTab } from './components/tabs/AboutModelTab';
import { LoadDataModal } from './components/LoadDataModal';
import { FeedbackDrawer, WorkshopFeedbackEntry } from './components/FeedbackDrawer';

type TabKey =
  | 'ringkasan'
  | 'dampak'
  | 'kunjungan'
  | 'waktu'
  | 'biaya'
  | 'prioritisasi'
  | 'peta'
  | 'asumsi'
  | 'metadata'
  | 'tentang';

export default function App() {
  const [lang, setLang] = useState<Language>('id');
  const [activeTab, setActiveTab] = useState<TabKey>('ringkasan');
  const [focusedDisease, setFocusedDisease] = useState<IndividualDiseaseId>('DM');

  const [districts, setDistricts] = useState<DistrictBaseline[]>(SYNTHETIC_DISTRICTS);
  const [parameters, setParameters] = useState<ModelParameter[]>(INITIAL_PARAMETERS);
  const [catalogue, setCatalogue] = useState<MetadataIndicator[]>(INITIAL_METADATA_CATALOGUE);

  const [config, setConfig] = useState<ScenarioConfig>({
    id: 'scen_initial',
    name: 'ILP Fidelitas Tinggi (2025–2035)',
    useCase: 'investment',
    withStaffLimits: false,
    geographyLevel: 'national',
    selectedProvince: 'ALL',
    selectedDistrict: 'ALL',
    comparator: 'current_ilp',
    fidelity: 'high',
    activeComponents: {
      C1: true,
      C2: true,
      C3: true,
      C4: true,
      C5: true,
      C6: true,
    },
    horizonYear: 2035,
    districtBudgetRupiah: 6_500_000_000,
  });

  // Track which model modules have been supplied with real uploaded data
  const [suppliedModules, setSuppliedModules] = useState<Record<ModelModuleId, boolean>>({
    'Kunjungan & pemeriksaan': false,
    'Layanan lanjutan': false,
    'Model TB': false,
    'Model HT-DM': false,
    'LiST/KIA': false,
    'Waktu kerja': false,
    Biaya: false,
    Validasi: false,
  });

  const [precomputedOutput, setPrecomputedOutput] = useState<SimulationOutput | null>(null);

  // Pre-seed 2 benchmark saved scenarios so side-by-side comparison works out of the box
  const [savedScenarios, setSavedScenarios] = useState<SimulationOutput[]>(() => {
    const lowCfg: ScenarioConfig = {
      id: 'scen_low',
      name: 'ILP Fidelitas Rendah (P33)',
      useCase: 'investment',
      withStaffLimits: false,
      geographyLevel: 'national',
      selectedProvince: 'ALL',
      selectedDistrict: 'ALL',
      comparator: 'current_ilp',
      fidelity: 'low',
      activeComponents: { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
      horizonYear: 2035,
      districtBudgetRupiah: 6_500_000_000,
    };
    const modCfg: ScenarioConfig = {
      id: 'scen_mod',
      name: 'ILP Fidelitas Sedang (P50)',
      useCase: 'investment',
      withStaffLimits: false,
      geographyLevel: 'national',
      selectedProvince: 'ALL',
      selectedDistrict: 'ALL',
      comparator: 'current_ilp',
      fidelity: 'moderate',
      activeComponents: { C1: true, C2: true, C3: true, C4: true, C5: true, C6: true },
      horizonYear: 2035,
      districtBudgetRupiah: 6_500_000_000,
    };
    return [
      runSimulation(SYNTHETIC_DISTRICTS, lowCfg, INITIAL_PARAMETERS),
      runSimulation(SYNTHETIC_DISTRICTS, modCfg, INITIAL_PARAMETERS),
    ];
  });

  const [isLoadDataOpen, setIsLoadDataOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [focusedChartTitle, setFocusedChartTitle] = useState<string | null>(null);
  const [feedbackEntries, setFeedbackEntries] = useState<WorkshopFeedbackEntry[]>([
    {
      id: 'FB_SAMPLE_1',
      timestamp: '2026-11-18T09:30:00.000Z',
      reviewerUnit: 'Kelompok 3 (Dit. P2PTM & Tim Kerja TB)',
      referredTabOrChart: '2. Dampak Kesehatan — Kaskade Layanan HT/DM',
      q1RightQuestions:
        'Pertanyaan prioritisasi komponen per kab/kota sangat relevan untuk menyusun menu DAK Non-Fisik BOK 2027.',
      q2WhatIsMissing:
        'Perlu memastikan biaya kalibrasi alat tensimeter/glukometer posyandu dan insentif kader dari APBDes tercatat per regional.',
      q3ComponentLinksAccurate:
        'Ketika jam kerja nakes puskesmas habis, di lapangan tindak lanjut pasien PTM stabil dilimpahkan ke bidan/perawat Pustu.',
      q4DataToTestModel:
        'Data Kohort ASIK PTM 2024–2025, SITB, dan Klaim Prolanis/PRB BPJS Kesehatan.',
    },
  ]);

  const dict = t(lang);

  // Sync parameter dataStatus with catalogue indicator statuses
  const syncedParameters = useMemo(() => {
    return parameters.map((p) => {
      if (p.linkedIndicatorIds.length === 0) return p;
      const linked = catalogue.filter((c) => p.linkedIndicatorIds.includes(c.id));
      if (linked.length === 0) return p;
      const allAvail = linked.every((l) => l.status === 'Tersedia');
      const allNone = linked.every((l) => l.status === 'Tidak tersedia');
      return {
        ...p,
        dataStatus: allAvail
          ? ('Tersedia' as const)
          : allNone
            ? ('Tidak tersedia' as const)
            : ('Tersedia sebagian' as const),
      };
    });
  }, [parameters, catalogue]);

  // Compute current simulation output (or return precomputed JSON output if loaded)
  const simulationOutput = useMemo(() => {
    if (precomputedOutput) return precomputedOutput;
    return runSimulation(districts, config, syncedParameters);
  }, [districts, config, syncedParameters, precomputedOutput]);

  // Check if all modules are supplied with real data or if the active tab's module is supplied
  const tabToModuleMap: Record<TabKey, ModelModuleId | null> = {
    ringkasan: null,
    dampak: 'Model HT-DM',
    kunjungan: 'Kunjungan & pemeriksaan',
    waktu: 'Waktu kerja',
    biaya: 'Biaya',
    prioritisasi: 'Biaya',
    peta: null,
    asumsi: 'Validasi',
    metadata: 'Validasi',
    tentang: null,
  };

  const allModulesReal =
    precomputedOutput !== null ||
    MODEL_MODULES.every((m) => suppliedModules[m]);
  const anyModuleReal =
    precomputedOutput !== null ||
    MODEL_MODULES.some((m) => suppliedModules[m]);
  const activeTabModule = tabToModuleMap[activeTab];
  const isCurrentTabFullyReal =
    allModulesReal || (activeTabModule !== null && suppliedModules[activeTabModule]);

  const handleRunScenario = () => {
    setPrecomputedOutput(null);
    const fidelityLabel =
      config.fidelity === 'high'
        ? lang === 'id'
          ? 'Fidelitas Tinggi'
          : 'High Fidelity'
        : config.fidelity === 'moderate'
          ? lang === 'id'
            ? 'Fidelitas Sedang'
            : 'Moderate Fidelity'
          : config.fidelity === 'low'
            ? lang === 'id'
              ? 'Fidelitas Rendah'
              : 'Low Fidelity'
            : lang === 'id'
              ? 'Kustom'
              : 'Custom';
    setConfig((prev) => ({
      ...prev,
      id: `scen_${Date.now()}`,
      name: `ILP ${fidelityLabel} (${prev.withStaffLimits ? 'Batas Nakes' : 'Tanpa Batas'}, ${prev.horizonYear})`,
    }));
  };

  const handleSaveScenario = () => {
    if (savedScenarios.length >= 4) return;
    const savedCopy: SimulationOutput = {
      ...simulationOutput,
      config: {
        ...simulationOutput.config,
        id: `saved_${Date.now()}`,
      },
    };
    setSavedScenarios((prev) => [...prev, savedCopy]);
  };

  const handleOpenFeedbackForChart = (chartTitle: string) => {
    setFocusedChartTitle(chartTitle);
    setIsFeedbackOpen(true);
  };

  const tabItems: { key: TabKey; label: string }[] = [
    { key: 'ringkasan', label: dict.tabs.ringkasan },
    { key: 'dampak', label: dict.tabs.dampak },
    { key: 'kunjungan', label: dict.tabs.kunjungan },
    { key: 'waktu', label: dict.tabs.waktu },
    { key: 'biaya', label: dict.tabs.biaya },
    { key: 'prioritisasi', label: dict.tabs.prioritisasi },
    { key: 'peta', label: dict.tabs.peta },
    { key: 'asumsi', label: dict.tabs.asumsi },
    { key: 'metadata', label: dict.tabs.metadata },
    { key: 'tentang', label: dict.tabs.tentang },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Zone 1 Brand Wordmark | Zone 2 Quick Links | Zone 3 Actions */}
      <header className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between gap-6 sticky top-0 z-30">
        {/* Zone 1: Brand Title */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('ringkasan');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          {dict.appTitle}
        </a>

        {/* Zone 2: Concise Top Nav Links */}
        <nav className="hidden xl:flex items-center gap-6 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('ringkasan')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'id' ? 'Kasus Investasi' : 'Investment Case'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prioritisasi')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'id' ? 'Prioritisasi BOK' : 'Prioritisation'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('metadata')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'id' ? 'Inventori Metadata' : 'Metadata Inventory'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tentang')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'id' ? 'Metodologi & Uji Model' : 'Methodology & Tests'}
          </button>
        </nav>

        {/* Zone 3: Workspace Utility Actions (Muat Data, Masukan, ID/EN Toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsLoadDataOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-teal-700" />
            <span>{dict.loadDataBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFocusedChartTitle(null);
              setIsFeedbackOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-teal-700" />
            <span>
              {dict.feedbackBtn} ({feedbackEntries.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Switch Language ID / EN"
          >
            <Globe className="w-3.5 h-3.5 text-slate-600" />
            <span>{lang === 'id' ? 'ID · EN' : 'EN · ID'}</span>
          </button>
        </div>
      </header>

      {/* Persistent Illustrative Values Banner (Disappears for modules fully supplied with real data) */}
      {!isCurrentTabFullyReal ? (
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="font-medium">
              {anyModuleReal ? dict.partialRealBanner : dict.illustrativeBanner}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-amber-900">
            <span>
              {MODEL_MODULES.filter((m) => suppliedModules[m]).length}/{MODEL_MODULES.length} modul data riil
            </span>
            <button
              type="button"
              onClick={() => setIsLoadDataOpen(true)}
              className="underline font-semibold hover:text-amber-950 cursor-pointer"
            >
              {dict.loadDataBtn} →
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-1.5 flex items-center justify-between text-xs text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-medium">{dict.fullRealBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsLoadDataOpen(true)}
            className="text-[11px] font-mono underline text-emerald-900"
          >
            Kelola Data
          </button>
        </div>
      )}

      {/* Main Layout: Left Sidebar + Right Tabbed Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <ScenarioSidebar
          config={config}
          districts={districts}
          lang={lang}
          savedScenarios={savedScenarios}
          currentOutput={simulationOutput}
          onChangeConfig={setConfig}
          onRunScenario={handleRunScenario}
          onSaveScenario={handleSaveScenario}
          onRemoveSavedScenario={(id) =>
            setSavedScenarios((prev) => prev.filter((s) => s.config.id !== id))
          }
          onClearSavedScenarios={() => setSavedScenarios([])}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          {/* 10 Main Tabs Navigation Bar */}
          <div className="bg-white border-b border-slate-200 px-5 pt-2 flex items-center gap-1 overflow-x-auto">
            {tabItems.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-teal-700 text-teal-900 bg-teal-50/40'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Viewport */}
          <div className="p-5 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
            {activeTab === 'ringkasan' && (
              <SummaryTab
                output={simulationOutput}
                savedScenarios={savedScenarios}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
                onNavigateToDisease={(disease) => {
                  setFocusedDisease(disease);
                  setActiveTab('dampak');
                }}
              />
            )}

            {activeTab === 'dampak' && (
              <HealthImpactTab
                output={simulationOutput}
                savedScenarios={savedScenarios}
                lang={lang}
                initialDisease={focusedDisease}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'kunjungan' && (
              <VisitsChecksTab
                output={simulationOutput}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'waktu' && (
              <WorkloadCapacityTab
                output={simulationOutput}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'biaya' && (
              <CostBreakevenTab
                output={simulationOutput}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'prioritisasi' && (
              <PrioritisationTab
                output={simulationOutput}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'peta' && (
              <MapTab
                output={simulationOutput}
                lang={lang}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'asumsi' && (
              <AssumptionsTab
                output={simulationOutput}
                parameters={syncedParameters}
                lang={lang}
                onUpdateParameter={(id, field, value) => {
                  setParameters((prev) =>
                    prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
                  );
                }}
                onResetParameters={() => setParameters(INITIAL_PARAMETERS)}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'metadata' && (
              <DataMetadataTab
                catalogue={catalogue}
                lang={lang}
                onUpdateCatalogueItem={(id, patch) =>
                  setCatalogue((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
                  )
                }
                onAddCatalogueItem={(newItem) =>
                  setCatalogue((prev) => [newItem, ...prev])
                }
                onImportCatalogue={(items) => setCatalogue(items)}
                onOpenFeedback={handleOpenFeedbackForChart}
              />
            )}

            {activeTab === 'tentang' && <AboutModelTab lang={lang} />}
          </div>
        </main>
      </div>

      {/* Prompt 3: "Muat Data" (Load Data) Dialog */}
      <LoadDataModal
        isOpen={isLoadDataOpen}
        onClose={() => setIsLoadDataOpen(false)}
        districts={districts}
        lang={lang}
        suppliedModules={suppliedModules}
        onApplyUploadedDistricts={(updatedDistricts, modulesUpdated) => {
          setDistricts(updatedDistricts);
          setSuppliedModules((prev) => {
            const next = { ...prev };
            for (const m of modulesUpdated) {
              next[m] = true;
            }
            return next;
          });
        }}
        onApplyPrecomputedOutput={(precomputed) => {
          setPrecomputedOutput(precomputed);
          setSuppliedModules({
            'Kunjungan & pemeriksaan': true,
            'Layanan lanjutan': true,
            'Model TB': true,
            'Model HT-DM': true,
            'LiST/KIA': true,
            'Waktu kerja': true,
            Biaya: true,
            Validasi: true,
          });
        }}
        onResetToSynthetic={() => {
          setDistricts(SYNTHETIC_DISTRICTS);
          setPrecomputedOutput(null);
          setSuppliedModules({
            'Kunjungan & pemeriksaan': false,
            'Layanan lanjutan': false,
            'Model TB': false,
            'Model HT-DM': false,
            'LiST/KIA': false,
            'Waktu kerja': false,
            Biaya: false,
            Validasi: false,
          });
        }}
      />

      {/* Prompt 4: "Masukan" (Workshop Q&A Feedback) Side Panel */}
      <FeedbackDrawer
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        activeTabLabel={
          tabItems.find((t) => t.key === activeTab)?.label || dict.tabs.ringkasan
        }
        focusedChartTitle={focusedChartTitle}
        lang={lang}
        entries={feedbackEntries}
        onAddEntry={(entry) => setFeedbackEntries((prev) => [entry, ...prev])}
        onDeleteEntry={(id) =>
          setFeedbackEntries((prev) => prev.filter((e) => e.id !== id))
        }
      />
    </div>
  );
}
