import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  DollarSign,
  Globe,
  Package,
  TrendingUp,
  Zap,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatINRCompact, formatAxisINR } from './ui/TerminalUI';

export default function OverviewView({
  prices,
  records,
  inventory,
  forecast30,
  optimization,
  onNavigate,
  onGeneratePlan,
  isGeneratingPlan,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [rangeDays, setRangeDays] = useState(60);

  const latest = prices[prices.length - 1] || {};
  const prev30 = prices[Math.max(0, prices.length - 31)] || latest;

  const domDeltaPct = prev30.domesticPrice
    ? Number((((latest.domesticPrice - prev30.domesticPrice) / prev30.domesticPrice) * 100).toFixed(2))
    : 0;
  const intlDeltaPct = prev30.internationalLandedPrice
    ? Number((((latest.internationalLandedPrice - prev30.internationalLandedPrice) / prev30.internationalLandedPrice) * 100).toFixed(2))
    : 0;

  const stockCoverDays = Math.round(inventory.currentStockMT / Math.max(1, inventory.dailyConsumptionMT));
  const inventoryValuationINR = inventory.currentStockMT * (latest.domesticPrice || 0);
  const stockCapacityPct = Math.min(100, Math.round((inventory.currentStockMT / inventory.maxCapacityMT) * 100));
  const safetyPct = Math.round((inventory.safetyStockMT / inventory.maxCapacityMT) * 100);
  const reorderPct = Math.round((inventory.reorderPointMT / inventory.maxCapacityMT) * 100);

  // Combine historical tail + 30-day forecast for unified actual vs forecast line chart
  const combinedChartData = useMemo(() => {
    const histTail = prices.slice(-rangeDays).map((p) => ({
      date: p.date.slice(5),
      fullDate: p.date,
      domesticActual: p.domesticPrice,
      intlActual: p.internationalLandedPrice,
    }));

    const domForecastPts = forecast30?.domestic?.points || [];
    const intlForecastPts = forecast30?.international?.points || [];

    // Bridge last actual point to first forecast point so lines connect cleanly
    if (histTail.length > 0 && domForecastPts.length > 0) {
      const last = histTail[histTail.length - 1];
      last.domesticForecast = last.domesticActual;
      last.intlForecast = last.intlActual;
      last.domRange = [last.domesticActual, last.domesticActual];
    }

    const forecastRows = domForecastPts.map((pt, idx) => ({
      date: pt.date.slice(5),
      fullDate: pt.date,
      domesticForecast: pt.predicted,
      intlForecast: intlForecastPts[idx]?.predicted,
      domRange: [pt.lower80, pt.upper80],
    }));

    return [...histTail, ...forecastRows];
  }, [prices, forecast30, rangeDays]);

  const comparisonData = useMemo(() => {
    const step = Math.max(1, Math.floor(rangeDays / 12));
    return prices
      .slice(-rangeDays)
      .filter((_, idx) => idx % step === 0 || idx === rangeDays - 1)
      .map((p) => ({
        date: p.date.slice(5),
        Domestic: p.domesticPrice,
        'Intl Landed': p.internationalLandedPrice,
        'Intl FOB': p.internationalFobPrice,
      }));
  }, [prices, rangeDays]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records.slice(0, 6);
    return records
      .filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.supplier.toLowerCase().includes(q) ||
          r.source.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [records, searchQuery]);

  const summary = optimization?.summary || {};
  const stockHealthy = inventory.currentStockMT > inventory.reorderPointMT;

  return (
    <div className="space-y-5">
      {/* Page Title & Quick Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Procurement Intelligence Overview</h1>
          <p className="text-xs text-[#535E58]">
            Consolidated market pricing, forward forecast curves, inventory cover, and LP procurement guidance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E4E0D8] bg-white p-0.5 text-xs">
            {[30, 60, 90].map((d) => (
              <button
                key={d}
                onClick={() => setRangeDays(d)}
                className={`rounded px-2.5 py-1 font-mono-tabular font-medium transition-colors ${
                  rangeDays === d ? 'bg-[#1B4332] text-[#F8F6F1]' : 'text-[#535E58] hover:text-[#1C2420]'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
          <button
            onClick={onGeneratePlan}
            disabled={isGeneratingPlan}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-[#F8F6F1] transition-colors hover:bg-[#143326] disabled:opacity-60"
          >
            <Zap className="h-3.5 w-3.5" />
            {isGeneratingPlan ? 'Optimizing...' : 'Generate Procurement Plan'}
          </button>
        </div>
      </div>

      {/* 4 Compact KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Domestic Soybean Price"
          value={`${formatINR(latest.domesticPrice)}/MT`}
          subtext="Ex-Mandi Benchmark (INR Sample)"
          delta={domDeltaPct}
          deltaLabel="30D"
          statusTone={domDeltaPct > 2 ? 'warning' : 'neutral'}
          icon={DollarSign}
        />
        <KpiCard
          label="International Soybean Price"
          value={`${formatINR(latest.internationalLandedPrice)}/MT`}
          subtext={`FOB ${formatINR(latest.internationalFobPrice)} + Logistics`}
          delta={intlDeltaPct}
          deltaLabel="30D"
          statusTone={intlDeltaPct < 0 ? 'positive' : 'neutral'}
          icon={Globe}
        />
        <KpiCard
          label="Current Inventory"
          value={`${inventory.currentStockMT.toLocaleString('en-IN')} MT`}
          subtext={`Val: ${formatINRCompact(inventoryValuationINR)} · ${stockCoverDays}d cover`}
          delta={stockCapacityPct}
          deltaLabel="Cap"
          statusTone={stockHealthy ? 'positive' : 'warning'}
          icon={Package}
        />
        <KpiCard
          label="Forecast Price Trend (30D)"
          value={`${forecast30?.domestic?.projectedChangePct > 0 ? '+' : ''}${forecast30?.domestic?.projectedChangePct ?? 0}%`}
          subtext={`Target: ${formatINR(forecast30?.domestic?.horizonEndPrice)}/MT (${forecast30?.domestic?.direction || 'NEUTRAL'})`}
          delta={forecast30?.international?.projectedChangePct}
          deltaLabel="Intl"
          statusTone={forecast30?.domestic?.direction === 'BULLISH' ? 'warning' : 'positive'}
          icon={TrendingUp}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        <TerminalCard
          title="Historical & Forecast Soybean Price Trajectory"
          subtitle="Solid lines: actual historical quotes (₹/MT) · Dashed lines & shaded band: 30-day ML forecast (80% CI)"
          className="lg:col-span-7"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={combinedChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#535E58' }} minTickGap={22} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }}
                  formatter={(value, name) => [Array.isArray(value) ? `${formatINR(value[0])} – ${formatINR(value[1])}` : formatINR(value), name]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="domRange" name="Domestic 80% CI" stroke="none" fill="#1B4332" fillOpacity={0.1} />
                <Line type="monotone" dataKey="domesticActual" name="Domestic Actual" stroke="#1B4332" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="intlActual" name="Intl Landed Actual" stroke="#B45309" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="domesticForecast" name="Domestic Forecast" stroke="#1B4332" strokeWidth={2} strokeDasharray="5 4" dot={false} />
                <Line type="monotone" dataKey="intlForecast" name="Intl Forecast" stroke="#B45309" strokeWidth={2} strokeDasharray="5 4" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>

        <TerminalCard
          title="Domestic vs. International Cost Comparison"
          subtitle="Sample landed parity across selected lookback checkpoints (₹/MT)"
          className="lg:col-span-5"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#535E58' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} formatter={(v) => formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Domestic" fill="#1B4332" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Intl Landed" fill="#5C6B57" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Intl FOB" fill="#D97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>
      </div>

      {/* Recommendation Panel & Inventory Indicator */}
      <div className="grid gap-5 lg:grid-cols-12">
        <TerminalCard
          title="Decision Intelligence Recommendation"
          subtitle={`Solver: ${optimization?.solver || 'Linear Programming Optimizer'}`}
          action={
            <button
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-[#1B4332] hover:underline"
            >
              Open Full Planner →
            </button>
          }
          className="lg:col-span-7"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <div className="text-[11px] font-medium text-[#535E58]">Recommended Immediate Order</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#1B4332]">
                {summary.recommendedImmediatePurchaseMT?.toLocaleString() || '0'} MT
              </div>
              <div className="mt-0.5 text-[11px] text-[#535E58]">Window 1 (Days 1–15)</div>
            </div>
            <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <div className="text-[11px] font-medium text-[#535E58]">Preferable Sourcing Mix</div>
              <div className="mt-1 text-sm font-semibold text-[#1C2420]">
                {summary.recommendedChannel || 'Blended'}
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-[#5C6B57]">
                Avg {formatINR(summary.weightedAvgLandedCostPerMT)}/MT
              </div>
            </div>
            <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <div className="text-[11px] font-medium text-[#535E58]">Est. 60D Landed Spend</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#1C2420]">
                {formatINRCompact(summary.estimatedTotalLandedCostUSD)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#535E58]">Zero safety-stock breach</div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#1B4332]/20 bg-[#1B4332]/[0.04] px-3.5 py-2.5 text-xs">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
              <span>
                {summary.totalInternationalMT > 0 && summary.totalDomesticMT > 0 ? (
                  <>
                    Lock <strong className="font-mono-tabular">{summary.totalDomesticMT?.toLocaleString()} MT</strong> domestic spot to bridge the 22-day maritime transit window while securing{' '}
                    <strong className="font-mono-tabular">{summary.totalInternationalMT?.toLocaleString()} MT</strong> via lower-cost international landed contracts.
                  </>
                ) : summary.totalInternationalMT > 0 ? (
                  <>
                    Execute <strong className="font-mono-tabular">{summary.totalInternationalMT?.toLocaleString()} MT</strong> via international landed contracts to capture forward import cost savings.
                  </>
                ) : (
                  <>
                    Execute <strong className="font-mono-tabular">{(summary.totalDomesticMT || 0).toLocaleString()} MT</strong> via domestic spot/contracts to capture lower domestic landed parity and 5-day rapid replenishment.
                  </>
                )}
              </span>
            </div>
            <button
              onClick={onGeneratePlan}
              className="shrink-0 rounded bg-[#1B4332] px-3 py-1.5 text-[11px] font-semibold text-[#F8F6F1] hover:bg-[#143326]"
            >
              Generate Procurement Plan
            </button>
          </div>
        </TerminalCard>

        <TerminalCard
          title="Inventory Availability & Stock Cover"
          subtitle="Silo utilization vs. reorder and safety-stock thresholds"
          action={<StatusPill status={stockHealthy ? 'Healthy' : 'Watch'} />}
          className="lg:col-span-5"
        >
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#1C2420]">Total On-Hand Stock</span>
                <span className="font-mono-tabular font-semibold">
                  {inventory.currentStockMT.toLocaleString()} / {inventory.maxCapacityMT.toLocaleString()} MT ({stockCapacityPct}%)
                </span>
              </div>
              <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-[#F2EFE8]">
                <div
                  className="h-full rounded-full bg-[#1B4332] transition-all"
                  style={{ width: `${stockCapacityPct}%` }}
                />
                <div
                  title={`Safety Stock: ${inventory.safetyStockMT} MT`}
                  className="absolute top-0 h-full w-0.5 bg-[#991B1B]"
                  style={{ left: `${safetyPct}%` }}
                />
                <div
                  title={`Reorder Point: ${inventory.reorderPointMT} MT`}
                  className="absolute top-0 h-full w-0.5 bg-[#B45309]"
                  style={{ left: `${reorderPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono-tabular text-[11px] text-[#535E58]">
                <span className="text-[#991B1B]">Safety: {inventory.safetyStockMT} MT</span>
                <span className="text-[#B45309]">Reorder: {inventory.reorderPointMT} MT</span>
                <span>Max: {inventory.maxCapacityMT} MT</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="rounded border border-[#E4E0D8] bg-[#FAF9F5] px-3 py-2">
                <div className="text-[11px] text-[#535E58]">Days of Cover</div>
                <div className="font-mono-tabular text-base font-bold text-[#1C2420]">{stockCoverDays} days</div>
              </div>
              <div className="rounded border border-[#E4E0D8] bg-[#FAF9F5] px-3 py-2">
                <div className="text-[11px] text-[#535E58]">Daily Crush Burn</div>
                <div className="font-mono-tabular text-base font-bold text-[#1C2420]">{inventory.dailyConsumptionMT} MT/d</div>
              </div>
            </div>

            {stockCoverDays < 22 && (
              <div className="flex items-center gap-2 rounded border border-[#B45309]/25 bg-[#B45309]/10 px-3 py-1.5 text-[11px] text-[#B45309]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Stock cover ({stockCoverDays}d) is below international lead time (22d). Maintain domestic bridge orders.
              </div>
            )}
          </div>
        </TerminalCard>
      </div>

      {/* Recent Procurement Activity Table */}
      <TerminalCard
        title="Recent Procurement Activity"
        subtitle="Sample purchase orders and contract deliveries"
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#535E58]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter PO, supplier, status..."
              className="rounded border border-[#E4E0D8] bg-[#FAF9F5] py-1.5 pl-8 pr-3 text-xs text-[#1C2420] placeholder:text-[#535E58]/70 focus:border-[#1B4332] focus:outline-none"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                <th className="py-2 pr-3">PO Number</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Supplier</th>
                <th className="py-2 pr-3">Channel</th>
                <th className="py-2 pr-3 text-right">Volume</th>
                <th className="py-2 pr-3 text-right">Landed ₹/MT</th>
                <th className="py-2 pr-3 text-right">Total Cost</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D8]">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#FAF9F5]">
                  <td className="py-2.5 pr-3 font-mono-tabular font-semibold text-[#1C2420]">{rec.id}</td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[#535E58]">{rec.date}</td>
                  <td className="py-2.5 pr-3 font-medium text-[#1C2420]">{rec.supplier}</td>
                  <td className="py-2.5 pr-3 text-[#535E58]">{rec.source}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{rec.quantityMT.toLocaleString('en-IN')} MT</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{formatINR(rec.unitPriceUSD)}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular font-medium">{formatINRCompact(rec.landedCostUSD)}</td>
                  <td className="py-2.5 text-right">
                    <StatusPill status={rec.status} />
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-xs text-[#535E58]">
                    No procurement records match "{searchQuery}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </TerminalCard>
    </div>
  );
}
