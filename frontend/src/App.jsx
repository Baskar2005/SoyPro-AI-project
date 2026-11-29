import React, { useEffect, useState } from 'react';
import LandingPage from './components/LandingPage';
import SidebarLayout from './components/SidebarLayout';
import OverviewView from './components/OverviewView';
import MarketIntelligenceView from './components/MarketIntelligenceView';
import PriceForecastingView from './components/PriceForecastingView';
import ProcurementPlannerView from './components/ProcurementPlannerView';
import SourcingComparisonView from './components/SourcingComparisonView';
import InventoryMonitoringView from './components/InventoryMonitoringView';
import ScenarioSimulatorView from './components/ScenarioSimulatorView';
import ReportsAnalyticsView from './components/ReportsAnalyticsView';
import SettingsView from './components/SettingsView';
import { SampleDataBanner } from './components/ui/TerminalUI';
import {
  fetchDashboardBundle,
  fetchForecast,
  runOptimization,
  saveMarketPriceEntry,
  createProcurementOrder,
  updateInventorySettings,
  updateFxSettings,
  resetDemoState,
} from './services/apiClient';

export default function App() {
  const [viewMode, setViewMode] = useState('landing'); // 'landing' | 'dashboard'
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const [bundle, setBundle] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    const data = await fetchDashboardBundle();
    setBundle(data);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [viewMode, activeTab]);

  const handleGeneratePlan = async () => {
    if (!bundle) return;
    setGeneratingPlan(true);
    try {
      const latest = bundle.prices[bundle.prices.length - 1];
      const domEnd = bundle.forecast30?.domestic?.horizonEndPrice || latest.domesticPrice;
      const intlEnd = bundle.forecast30?.international?.horizonEndPrice || latest.internationalLandedPrice;
      const opt = await runOptimization({
        periods: 4,
        periodDays: 15,
        initialStockMT: bundle.inventory.currentStockMT,
        dailyConsumptionMT: bundle.inventory.dailyConsumptionMT,
        safetyStockMT: bundle.inventory.safetyStockMT,
        maxCapacityMT: bundle.inventory.maxCapacityMT,
        domesticPrices: [latest.domesticPrice, (latest.domesticPrice + domEnd) / 2, domEnd, domEnd * 1.01],
        intlLandedPrices: [latest.internationalLandedPrice, (latest.internationalLandedPrice + intlEnd) / 2, intlEnd, intlEnd * 1.012],
      });
      setBundle((prev) => ({ ...prev, optimization: opt }));
      setActiveTab('planner');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleAddMarketEntry = async (entry) => {
    const res = await saveMarketPriceEntry(entry);
    const updatedPrices = [...bundle.prices];
    const idx = updatedPrices.findIndex((p) => p.date === res.entry.date);
    if (idx >= 0) updatedPrices[idx] = res.entry;
    else {
      updatedPrices.push(res.entry);
      updatedPrices.sort((a, b) => a.date.localeCompare(b.date));
    }
    const newForecast = await fetchForecast(30, updatedPrices);
    setBundle((prev) => ({ ...prev, prices: updatedPrices, forecast30: newForecast }));
  };

  const handleCommitOrder = async (order) => {
    const res = await createProcurementOrder(order);
    setBundle((prev) => ({
      ...prev,
      records: [res.record, ...prev.records],
    }));
  };

  const handleUpdateInventory = async (patch) => {
    await updateInventorySettings(patch);
    setBundle((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, ...patch },
    }));
  };

  const handleUpdateFxConfig = async (patch) => {
    const updated = await updateFxSettings(patch);
    setBundle((prev) => ({
      ...prev,
      fxConfig: updated,
    }));
  };

  const handleResetDemo = async () => {
    await resetDemoState();
    await loadAll();
  };

  if (loading || !bundle) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1]">
        <div className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-4 text-center">
          <div className="font-mono-tabular text-xs font-bold tracking-widest text-[#1B4332]">SOYPRO AI</div>
          <p className="mt-1 text-xs text-[#535E58]">Initializing Commodity Intelligence Terminal...</p>
        </div>
      </div>
    );
  }

  if (viewMode === 'landing') {
    return (
      <LandingPage
        onEnterDashboard={() => setViewMode('dashboard')}
        latestMarket={bundle.prices[bundle.prices.length - 1]}
        inventory={bundle.inventory}
        optimization={bundle.optimization}
      />
    );
  }

  return (
    <SidebarLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      collapsed={sidebarCollapsed}
      onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      onBackToLanding={() => setViewMode('landing')}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <SampleDataBanner storeMode={bundle.storeMode} connectedToApi={bundle.connectedToApi} />

        {activeTab === 'overview' && (
          <OverviewView
            prices={bundle.prices}
            records={bundle.records}
            inventory={bundle.inventory}
            forecast30={bundle.forecast30}
            optimization={bundle.optimization}
            onNavigate={setActiveTab}
            onGeneratePlan={handleGeneratePlan}
            isGeneratingPlan={generatingPlan}
          />
        )}

        {activeTab === 'market' && (
          <MarketIntelligenceView prices={bundle.prices} fxConfig={bundle.fxConfig} onAddMarketEntry={handleAddMarketEntry} />
        )}

        {activeTab === 'forecasting' && (
          <PriceForecastingView prices={bundle.prices} initialForecast30={bundle.forecast30} />
        )}

        {activeTab === 'planner' && (
          <ProcurementPlannerView
            prices={bundle.prices}
            inventory={bundle.inventory}
            forecast30={bundle.forecast30}
            optimization={bundle.optimization}
            onUpdateOptimization={(opt) => setBundle((prev) => ({ ...prev, optimization: opt }))}
            onCommitOrder={handleCommitOrder}
          />
        )}

        {activeTab === 'sourcing' && <SourcingComparisonView prices={bundle.prices} fxConfig={bundle.fxConfig} />}

        {activeTab === 'inventory' && (
          <InventoryMonitoringView
            inventory={bundle.inventory}
            latestDomesticPrice={bundle.prices[bundle.prices.length - 1]?.domesticPrice}
            onUpdateInventory={handleUpdateInventory}
          />
        )}

        {activeTab === 'simulator' && (
          <ScenarioSimulatorView prices={bundle.prices} inventory={bundle.inventory} />
        )}

        {activeTab === 'reports' && (
          <ReportsAnalyticsView
            records={bundle.records}
            optimization={bundle.optimization}
            forecast30={bundle.forecast30}
            fxConfig={bundle.fxConfig}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            connectedToApi={bundle.connectedToApi}
            storeMode={bundle.storeMode}
            fxConfig={bundle.fxConfig}
            onUpdateFxConfig={handleUpdateFxConfig}
            onResetDemo={handleResetDemo}
          />
        )}
      </div>
    </SidebarLayout>
  );
}
