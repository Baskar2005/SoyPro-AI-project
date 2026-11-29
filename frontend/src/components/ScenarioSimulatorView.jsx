import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { SlidersHorizontal, AlertTriangle, RotateCcw } from 'lucide-react';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatINRCompact, formatAxisINR } from './ui/TerminalUI';

export default function ScenarioSimulatorView({ prices, inventory }) {
  const latest = prices[prices.length - 1] || {};

  const [scenario, setScenario] = useState({
    domesticShockPct: 8,
    intlShockPct: 12,
    shippingDelayDays: 7,
    purchaseQtyMT: 1800,
    sourcingChannel: 'Blended',
  });

  const sim = useMemo(() => {
    const baseDom = latest.domesticPrice || 528.4;
    const baseIntl = latest.internationalLandedPrice || 512.1;

    const stressedDom = baseDom * (1 + scenario.domesticShockPct / 100);
    const stressedIntl = baseIntl * (1 + scenario.intlShockPct / 100) + scenario.shippingDelayDays * 0.85; // demurrage impact

    const getMixCost = (domP, intlP) => {
      if (scenario.sourcingChannel === 'Domestic') return domP;
      if (scenario.sourcingChannel === 'International') return intlP;
      return domP * 0.35 + intlP * 0.65;
    };

    const baseUnitCost = getMixCost(baseDom, baseIntl);
    const stressedUnitCost = getMixCost(stressedDom, stressedIntl);

    const baseTotal = baseUnitCost * scenario.purchaseQtyMT;
    const stressedTotal = stressedUnitCost * scenario.purchaseQtyMT;
    const costDelta = stressedTotal - baseTotal;

    const effectiveLeadDays =
      scenario.sourcingChannel === 'Domestic'
        ? 5 + Math.round(scenario.shippingDelayDays * 0.25)
        : 22 + scenario.shippingDelayDays;

    const coverDays = Math.round(inventory.currentStockMT / Math.max(1, inventory.dailyConsumptionMT));
    const stockAtArrival = inventory.currentStockMT - inventory.dailyConsumptionMT * effectiveLeadDays;
    const breachMT = Math.max(0, inventory.safetyStockMT - stockAtArrival);

    const riskStatus = breachMT > 0 ? 'Critical' : costDelta > 80000 ? 'Watch' : 'Healthy';

    const chartData = [
      {
        label: 'Domestic 100%',
        Baseline: Math.round(baseDom * scenario.purchaseQtyMT),
        Stressed: Math.round(stressedDom * scenario.purchaseQtyMT),
      },
      {
        label: 'Blended (35/65)',
        Baseline: Math.round((baseDom * 0.35 + baseIntl * 0.65) * scenario.purchaseQtyMT),
        Stressed: Math.round((stressedDom * 0.35 + stressedIntl * 0.65) * scenario.purchaseQtyMT),
      },
      {
        label: 'International 100%',
        Baseline: Math.round(baseIntl * scenario.purchaseQtyMT),
        Stressed: Math.round(stressedIntl * scenario.purchaseQtyMT),
      },
    ];

    return {
      stressedDom,
      stressedIntl,
      baseTotal,
      stressedTotal,
      costDelta,
      effectiveLeadDays,
      coverDays,
      stockAtArrival: Math.round(stockAtArrival),
      breachMT: Math.round(breachMT),
      riskStatus,
      chartData,
    };
  }, [latest, inventory, scenario]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Scenario Simulator</h1>
          <p className="text-xs text-[#535E58]">
            Stress-test price spikes, maritime shipping delays, channel shifts, and alternative lot quantities.
          </p>
        </div>
        <button
          onClick={() =>
            setScenario({
              domesticShockPct: 0,
              intlShockPct: 0,
              shippingDelayDays: 0,
              purchaseQtyMT: 1800,
              sourcingChannel: 'Blended',
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E0D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2420] hover:bg-[#F2EFE8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Baseline
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Simulated Total Spend"
          value={formatINRCompact(sim.stressedTotal)}
          subtext={`Baseline: ${formatINRCompact(sim.baseTotal)}`}
          delta={Number((((sim.stressedTotal - sim.baseTotal) / Math.max(1, sim.baseTotal)) * 100).toFixed(1))}
          statusTone={sim.costDelta > 0 ? 'warning' : 'positive'}
          icon={SlidersHorizontal}
        />
        <KpiCard label="Cost Impact Variance" value={`${sim.costDelta >= 0 ? '+' : '-'}${formatINRCompact(Math.abs(sim.costDelta))}`} subtext={`${scenario.purchaseQtyMT.toLocaleString('en-IN')} MT lot`} statusTone="warning" />
        <KpiCard label="Effective Transit Lead" value={`${sim.effectiveLeadDays} Days`} subtext={`Current cover: ${sim.coverDays} days`} statusTone={sim.breachMT > 0 ? 'critical' : 'neutral'} />
        <div className="flex flex-col justify-between rounded-lg border border-[#E4E0D8] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">Supply Continuity Risk</span>
          <div className="mt-1 font-mono-tabular text-lg font-bold text-[#1C2420]">
            {sim.breachMT > 0 ? `${sim.breachMT.toLocaleString()} MT Deficit` : 'Buffer Intact'}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-[#535E58]">Arrival stock: {sim.stockAtArrival.toLocaleString()} MT</span>
            <StatusPill status={sim.riskStatus} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <TerminalCard title="Stress Parameters" subtitle="Adjust market shock sliders to observe real-time exposure" className="lg:col-span-5">
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-medium">
                <span>Domestic Price Shock</span>
                <span className="font-mono-tabular font-semibold text-[#1B4332]">
                  {scenario.domesticShockPct > 0 ? '+' : ''}{scenario.domesticShockPct}% ({formatINR(sim.stressedDom)}/MT)
                </span>
              </div>
              <input
                type="range"
                min="-15"
                max="35"
                value={scenario.domesticShockPct}
                onChange={(e) => setScenario({ ...scenario, domesticShockPct: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#1B4332]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium">
                <span>International Landed Shock</span>
                <span className="font-mono-tabular font-semibold text-[#B45309]">
                  {scenario.intlShockPct > 0 ? '+' : ''}{scenario.intlShockPct}% ({formatINR(sim.stressedIntl)}/MT)
                </span>
              </div>
              <input
                type="range"
                min="-15"
                max="35"
                value={scenario.intlShockPct}
                onChange={(e) => setScenario({ ...scenario, intlShockPct: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#B45309]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium">
                <span>Port / Shipping Delay</span>
                <span className="font-mono-tabular font-semibold">+{scenario.shippingDelayDays} days</span>
              </div>
              <input
                type="range"
                min="0"
                max="21"
                value={scenario.shippingDelayDays}
                onChange={(e) => setScenario({ ...scenario, shippingDelayDays: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#1B4332]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium">
                <span>Alternative Purchase Quantity</span>
                <span className="font-mono-tabular font-semibold">{scenario.purchaseQtyMT.toLocaleString()} MT</span>
              </div>
              <input
                type="range"
                min="500"
                max="4000"
                step="100"
                value={scenario.purchaseQtyMT}
                onChange={(e) => setScenario({ ...scenario, purchaseQtyMT: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#1B4332]"
              />
            </div>

            <div>
              <label className="block font-medium text-[#535E58]">Sourcing Strategy Mode</label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {['Domestic', 'Blended', 'International'].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setScenario({ ...scenario, sourcingChannel: mode })}
                    className={`rounded border px-2.5 py-1.5 font-medium ${
                      scenario.sourcingChannel === mode
                        ? 'border-[#1B4332] bg-[#1B4332] text-[#F8F6F1]'
                        : 'border-[#E4E0D8] bg-[#FAF9F5] text-[#535E58]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {sim.breachMT > 0 && (
              <div className="flex items-start gap-2 rounded border border-[#991B1B]/30 bg-[#991B1B]/10 p-3 text-[11px] text-[#991B1B]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  A +{scenario.shippingDelayDays} day delay under {scenario.sourcingChannel} sourcing breaches safety stock by{' '}
                  <strong>{sim.breachMT.toLocaleString()} MT</strong>. Mitigation: shift at least {Math.min(scenario.purchaseQtyMT, sim.breachMT + 250)} MT to domestic spot (5-day lead).
                </span>
              </div>
            )}
          </div>
        </TerminalCard>

        <TerminalCard
          title="Baseline vs. Stressed Cost Across Sourcing Channels"
          subtitle="Total lot procurement expenditure comparison (INR)"
          className="lg:col-span-7"
        >
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sim.chartData} margin={{ top: 10, right: 16, left: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#1C2420' }} />
                <YAxis tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} width={82} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} formatter={(v) => formatINRCompact(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Baseline" fill="#5C6B57" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Stressed" fill="#B45309" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>
      </div>
    </div>
  );
}
