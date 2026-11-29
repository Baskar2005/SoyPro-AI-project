import React, { useState } from 'react';
import { Zap, ShieldAlert, CheckCircle2, ArrowRight, Plus } from 'lucide-react';
import { runOptimization } from '../services/apiClient';
import { StatusPill, TerminalCard, formatINR, formatINRCompact } from './ui/TerminalUI';

export default function ProcurementPlannerView({
  prices,
  inventory,
  forecast30,
  optimization,
  onUpdateOptimization,
  onCommitOrder,
}) {
  const latest = prices[prices.length - 1] || {};
  const domEnd = forecast30?.domestic?.horizonEndPrice || latest.domesticPrice;
  const intlEnd = forecast30?.international?.horizonEndPrice || latest.internationalLandedPrice;

  const [constraints, setConstraints] = useState({
    initialStockMT: inventory.currentStockMT,
    dailyConsumptionMT: inventory.dailyConsumptionMT,
    safetyStockMT: inventory.safetyStockMT,
    maxCapacityMT: inventory.maxCapacityMT,
    maxOrderPerPeriodMT: 2800,
    budgetLimitUSD: 3500000,
    domesticLeadDays: 5,
    intlLeadDays: 22,
  });

  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [committedNotice, setCommittedNotice] = useState('');

  const handleSolve = async (e) => {
    e?.preventDefault();
    setError('');
    setCommittedNotice('');

    if (constraints.dailyConsumptionMT <= 0 || constraints.safetyStockMT < 0 || constraints.maxCapacityMT < constraints.safetyStockMT) {
      setError('Invalid constraint values: verify consumption > 0 and max capacity >= safety stock.');
      return;
    }

    setRunning(true);
    try {
      const result = await runOptimization({
        periods: 4,
        periodDays: 15,
        ...constraints,
        domesticPrices: [
          latest.domesticPrice,
          Number(((latest.domesticPrice + domEnd) / 2).toFixed(2)),
          domEnd,
          Number((domEnd * 1.01).toFixed(2)),
        ],
        intlLandedPrices: [
          latest.internationalLandedPrice,
          Number(((latest.internationalLandedPrice + intlEnd) / 2).toFixed(2)),
          intlEnd,
          Number((intlEnd * 1.012).toFixed(2)),
        ],
      });
      onUpdateOptimization(result);
    } catch (err) {
      setError(err.message || 'Optimization failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleCreatePoFromPlan = async () => {
    const w1 = optimization?.schedule?.[0];
    if (!w1 || w1.totalOrderMT <= 0) return;
    const isDomPrimary = w1.domesticQtyMT >= w1.internationalQtyMT;
    await onCommitOrder({
      supplier: isDomPrimary ? 'Heartland Agri-Commodities (Sample)' : 'Paranagua Bulk Exports (Sample)',
      source: isDomPrimary ? 'Domestic' : 'International',
      quantityMT: w1.totalOrderMT,
      unitPriceUSD: isDomPrimary ? w1.domesticPriceUSD : w1.intlLandedPriceUSD,
      leadTimeDays: isDomPrimary ? constraints.domesticLeadDays : constraints.intlLeadDays,
      status: 'Scheduled',
      grade: isDomPrimary ? 'FAQ Grade I' : 'Non-GMO Import',
    });
    setCommittedNotice(`Scheduled sample PO for ${w1.totalOrderMT.toLocaleString()} MT in Window 1.`);
  };

  const s = optimization?.summary || {};
  const schedule = optimization?.schedule || [];
  const stockCoverDays = Math.round(constraints.initialStockMT / Math.max(1, constraints.dailyConsumptionMT));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Procurement Planner & Decision Intelligence</h1>
          <p className="text-xs text-[#535E58]">
            Linear programming optimization balancing forward prices, lead times, silo capacity, and safety-stock constraints.
          </p>
        </div>

        <button
          onClick={handleSolve}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#F8F6F1] shadow-sm hover:bg-[#143326] disabled:opacity-60"
        >
          <Zap className="h-3.5 w-3.5" />
          {running ? 'Solving LP Model...' : 'Generate Procurement Plan'}
        </button>
      </div>

      {/* G. Decision Intelligence: 5 Explainable Questions */}
      <TerminalCard
        title="Explainable Decision Intelligence Brief"
        subtitle={`Solver Engine: ${optimization?.solver || 'Linear Programming'}`}
        action={<StatusPill status={optimization?.status === 'optimal' ? 'Optimal' : 'Watch'} />}
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3.5">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#5C6B57]">
              01 / WHEN TO PURCHASE
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#1C2420]">Immediate (Days 1–15)</div>
            <p className="mt-1 text-xs leading-relaxed text-[#535E58]">
              Current {stockCoverDays}-day cover falls below the {constraints.intlLeadDays}-day import lead time; Window 1 execution avoids buffer dip.
            </p>
          </div>

          <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3.5">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#5C6B57]">
              02 / HOW MUCH TO BUY
            </div>
            <div className="mt-1.5 font-mono-tabular text-sm font-bold text-[#1B4332]">
              {s.recommendedImmediatePurchaseMT?.toLocaleString() || 0} MT Now
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#535E58]">
              Total 60-day optimized volume: <strong className="font-mono-tabular">{s.totalHorizonPurchaseMT?.toLocaleString() || 0} MT</strong> across 4 windows.
            </p>
          </div>

          <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3.5">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#5C6B57]">
              03 / PREFERABLE SOURCING
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#1C2420]">{s.recommendedChannel || 'Blended'}</div>
            <p className="mt-1 text-xs leading-relaxed text-[#535E58]">
              {s.totalInternationalMT > 0 && s.totalDomesticMT > 0
                ? `Domestic (${s.totalDomesticMT?.toLocaleString()} MT) covers near-term crush; International (${s.totalInternationalMT?.toLocaleString()} MT) captures landed discount.`
                : s.totalInternationalMT > 0
                ? `International (${s.totalInternationalMT?.toLocaleString()} MT) yields lower total landed cost across forward windows.`
                : `Domestic Spot / Contract (${(s.totalDomesticMT || 0).toLocaleString()} MT) wins on both landed parity and ${constraints.domesticLeadDays}-day lead time.`}
            </p>
          </div>

          <div className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-3.5">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#5C6B57]">
              04 / EST. LANDED COST
            </div>
            <div className="mt-1.5 font-mono-tabular text-sm font-bold text-[#1C2420]">
              {formatINRCompact(s.estimatedTotalLandedCostUSD)}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#535E58]">
              Weighted avg <strong className="font-mono-tabular">{formatINR(s.weightedAvgLandedCostPerMT)}/MT</strong> + {formatINRCompact(s.estimatedHoldingCostUSD)} holding.
            </p>
          </div>

          <div className="rounded-md border border-[#B45309]/30 bg-[#B45309]/[0.05] p-3.5">
            <div className="flex items-center gap-1 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
              <ShieldAlert className="h-3 w-3" />
              05 / KEY RISKS
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#1C2420]">Port Transit & Price Drift</div>
            <p className="mt-1 text-xs leading-relaxed text-[#535E58]">
              A 5+ day maritime delay or +4% freight spike narrows import advantage. Test in Scenario Simulator.
            </p>
          </div>
        </div>

        {committedNotice && (
          <div className="mt-3 flex items-center gap-2 rounded border border-[#1B4332]/30 bg-[#1B4332]/10 px-3 py-2 text-xs text-[#1B4332]">
            <CheckCircle2 className="h-4 w-4" />
            {committedNotice}
          </div>
        )}
      </TerminalCard>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Constraint Configuration */}
        <TerminalCard
          title="Procurement Constraints"
          subtitle="Adjust plant burn, safety thresholds, and lead times"
          className="lg:col-span-4"
        >
          <form onSubmit={handleSolve} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-[#535E58]">Initial Stock (MT)</label>
                <input
                  type="number"
                  value={constraints.initialStockMT}
                  onChange={(e) => setConstraints({ ...constraints, initialStockMT: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Daily Burn (MT/d)</label>
                <input
                  type="number"
                  value={constraints.dailyConsumptionMT}
                  onChange={(e) => setConstraints({ ...constraints, dailyConsumptionMT: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Safety Stock (MT)</label>
                <input
                  type="number"
                  value={constraints.safetyStockMT}
                  onChange={(e) => setConstraints({ ...constraints, safetyStockMT: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Silo Capacity (MT)</label>
                <input
                  type="number"
                  value={constraints.maxCapacityMT}
                  onChange={(e) => setConstraints({ ...constraints, maxCapacityMT: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Dom Lead (Days)</label>
                <input
                  type="number"
                  value={constraints.domesticLeadDays}
                  onChange={(e) => setConstraints({ ...constraints, domesticLeadDays: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Intl Lead (Days)</label>
                <input
                  type="number"
                  value={constraints.intlLeadDays}
                  onChange={(e) => setConstraints({ ...constraints, intlLeadDays: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#535E58]">60-Day Budget Cap (INR – ₹)</label>
              <input
                type="number"
                step="50000"
                value={constraints.budgetLimitUSD}
                onChange={(e) => setConstraints({ ...constraints, budgetLimitUSD: Number(e.target.value) })}
                className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
              />
            </div>

            {error && <p className="text-[11px] font-medium text-[#991B1B]">{error}</p>}

            <button
              type="submit"
              disabled={running}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1B4332] px-3 py-2 font-semibold text-[#F8F6F1] hover:bg-[#143326]"
            >
              Re-Optimize Schedule
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </TerminalCard>

        {/* Multi-period Optimal Schedule Table */}
        <TerminalCard
          title="Optimal Multi-Period Procurement Schedule"
          subtitle="Minimized total landed + holding cost across 15-day execution windows"
          action={
            <button
              onClick={handleCreatePoFromPlan}
              className="inline-flex items-center gap-1 rounded border border-[#1B4332] px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] hover:bg-[#1B4332]/10"
            >
              <Plus className="h-3 w-3" />
              Stage Window 1 PO
            </button>
          }
          className="lg:col-span-8"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                  <th className="py-2 pr-3">Execution Window</th>
                  <th className="py-2 pr-3 text-right">Domestic Order</th>
                  <th className="py-2 pr-3 text-right">Intl Order</th>
                  <th className="py-2 pr-3 text-right">Total Qty</th>
                  <th className="py-2 pr-3 text-right">End Stock</th>
                  <th className="py-2 text-right">Est. Landed Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E0D8]">
                {schedule.map((row) => (
                  <tr key={row.period} className="hover:bg-[#FAF9F5]">
                    <td className="py-2.5 pr-3 font-medium text-[#1C2420]">{row.period}</td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular">{row.domesticQtyMT.toLocaleString()} MT</td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular text-[#1B4332] font-semibold">
                      {row.internationalQtyMT.toLocaleString()} MT
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular font-semibold">{row.totalOrderMT.toLocaleString()} MT</td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular">
                      <span className={row.safetyBreachMT > 0 ? 'font-semibold text-[#991B1B]' : 'text-[#535E58]'}>
                        {row.projectedEndingStockMT.toLocaleString()} MT
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular font-semibold">{formatINRCompact(row.estimatedCostUSD)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {optimization?.status === 'infeasible' && (
            <div className="mt-3 rounded border border-[#991B1B]/30 bg-[#991B1B]/10 p-3 text-xs text-[#991B1B]">
              Constraints are infeasible ({optimization.message}). Try raising the budget cap or max order per window.
            </div>
          )}
        </TerminalCard>
      </div>
    </div>
  );
}
