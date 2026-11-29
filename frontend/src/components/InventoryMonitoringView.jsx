import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Warehouse } from 'lucide-react';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatINRCompact } from './ui/TerminalUI';

export default function InventoryMonitoringView({ inventory, latestDomesticPrice = 510.7, onUpdateInventory }) {
  const [consumptionMode, setConsumptionMode] = useState('daily');
  const [editStock, setEditStock] = useState(String(inventory.currentStockMT));
  const [editBurn, setEditBurn] = useState(String(inventory.dailyConsumptionMT));
  const [notice, setNotice] = useState('');

  const coverDays = Math.round(inventory.currentStockMT / Math.max(1, inventory.dailyConsumptionMT));
  const daysToReorder = Math.max(
    0,
    Math.round((inventory.currentStockMT - inventory.reorderPointMT) / Math.max(1, inventory.dailyConsumptionMT))
  );
  const daysToSafety = Math.max(
    0,
    Math.round((inventory.currentStockMT - inventory.safetyStockMT) / Math.max(1, inventory.dailyConsumptionMT))
  );

  // 30-day stock burn projection assuming zero new arrivals
  const depletionCurve = useMemo(() => {
    const pts = [];
    for (let day = 0; day <= 30; day++) {
      const projected = Math.max(0, inventory.currentStockMT - inventory.dailyConsumptionMT * day);
      pts.push({
        day: `D+${day}`,
        stockMT: Math.round(projected),
        safetyMT: inventory.safetyStockMT,
        reorderMT: inventory.reorderPointMT,
      });
    }
    return pts;
  }, [inventory]);

  const handleSave = async (e) => {
    e.preventDefault();
    const s = Number(editStock);
    const b = Number(editBurn);
    if (s < 0 || s > inventory.maxCapacityMT || b <= 0) {
      setNotice('Error: Stock must be between 0 and max silo capacity; daily burn must be > 0.');
      return;
    }
    await onUpdateInventory({
      currentStockMT: s,
      dailyConsumptionMT: b,
      monthlyConsumptionMT: b * 30,
    });
    setNotice('Inventory telemetry updated.');
  };

  const alertLevel =
    inventory.currentStockMT <= inventory.safetyStockMT
      ? 'Critical'
      : inventory.currentStockMT <= inventory.reorderPointMT
      ? 'Watch'
      : 'Healthy';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Inventory Monitoring</h1>
          <p className="text-xs text-[#535E58]">
            Silo stock levels, plant crush consumption, supplier lead times, and safety-stock depletion alerts.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#E4E0D8] bg-white p-0.5 text-xs">
          <button
            onClick={() => setConsumptionMode('daily')}
            className={`rounded px-2.5 py-1 font-medium ${consumptionMode === 'daily' ? 'bg-[#1B4332] text-[#F8F6F1]' : 'text-[#535E58]'}`}
          >
            Daily Rate
          </button>
          <button
            onClick={() => setConsumptionMode('monthly')}
            className={`rounded px-2.5 py-1 font-medium ${consumptionMode === 'monthly' ? 'bg-[#1B4332] text-[#F8F6F1]' : 'text-[#535E58]'}`}
          >
            Monthly Rate
          </button>
        </div>
      </div>

      {/* Shortage / Safety Alerts */}
      {alertLevel !== 'Healthy' ? (
        <div className="flex items-center gap-2.5 rounded-md border border-[#991B1B]/30 bg-[#991B1B]/10 px-4 py-3 text-xs text-[#991B1B]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{alertLevel} Stock Alert:</strong> On-hand inventory ({inventory.currentStockMT.toLocaleString()} MT) has reached or dropped below threshold. Trigger immediate replenishment.
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2.5 rounded-md border border-[#1B4332]/25 bg-[#1B4332]/[0.05] px-4 py-3 text-xs text-[#1B4332]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              <strong>Buffer Healthy:</strong> {daysToReorder} days until reorder trigger ({inventory.reorderPointMT} MT) and {daysToSafety} days until safety-stock floor.
            </span>
          </div>
          <StatusPill status="Healthy" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Silo Stock"
          value={`${inventory.currentStockMT.toLocaleString('en-IN')} MT`}
          subtext={`Valuation: ${formatINRCompact(inventory.currentStockMT * latestDomesticPrice)}`}
          icon={Warehouse}
        />
        <KpiCard
          label={consumptionMode === 'daily' ? 'Daily Consumption' : 'Monthly Consumption'}
          value={
            consumptionMode === 'daily'
              ? `${inventory.dailyConsumptionMT} MT/day`
              : `${(inventory.dailyConsumptionMT * 30).toLocaleString('en-IN')} MT/mo`
          }
          subtext={`Burn value: ${formatINRCompact(inventory.dailyConsumptionMT * latestDomesticPrice)}/day`}
        />
        <KpiCard label="Runway Cover" value={`${coverDays} Days`} subtext={`Safety floor in ${daysToSafety} days`} statusTone={coverDays < 22 ? 'warning' : 'positive'} />
        <KpiCard label="Safety Stock Policy" value={`${inventory.safetyStockMT.toLocaleString('en-IN')} MT`} subtext={`Floor val: ${formatINRCompact(inventory.safetyStockMT * latestDomesticPrice)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <TerminalCard
          title="30-Day Stock Depletion Trajectory (Unreplenished Baseline)"
          subtitle="Projects days remaining before reorder point and safety-stock breach"
          className="lg:col-span-8"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={depletionCurve} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#535E58' }} minTickGap={16} />
                <YAxis tick={{ fontSize: 11, fill: '#535E58' }} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} />
                <ReferenceLine y={inventory.reorderPointMT} stroke="#B45309" strokeDasharray="4 4" label={{ value: 'Reorder Point', fontSize: 10, fill: '#B45309' }} />
                <ReferenceLine y={inventory.safetyStockMT} stroke="#991B1B" strokeDasharray="4 4" label={{ value: 'Safety Floor', fontSize: 10, fill: '#991B1B' }} />
                <Area type="monotone" dataKey="stockMT" name="Projected Stock (MT)" stroke="#1B4332" fill="#1B4332" fillOpacity={0.14} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>

        <TerminalCard title="Silo Telemetry & Calibration" subtitle="Update live stock or crush burn rate" className="lg:col-span-4">
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-[#535E58]">Current Stock (MT)</label>
              <input
                type="number"
                value={editStock}
                onChange={(e) => setEditStock(e.target.value)}
                className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium text-[#535E58]">Daily Plant Consumption (MT/day)</label>
              <input
                type="number"
                value={editBurn}
                onChange={(e) => setEditBurn(e.target.value)}
                className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
              />
            </div>
            <button type="submit" className="w-full rounded-md bg-[#1B4332] px-3 py-2 font-semibold text-[#F8F6F1] hover:bg-[#143326]">
              Update Inventory Metrics
            </button>
            {notice && <p className="text-[11px] font-medium text-[#1B4332]">{notice}</p>}
          </form>

          <div className="mt-5 space-y-2.5 border-t border-[#E4E0D8] pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">Storage Silo Breakdown</div>
            {(inventory.siloLocations || []).map((silo) => {
              const pct = Math.round((silo.stockMT / silo.capacityMT) * 100);
              return (
                <div key={silo.name} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#1C2420]">{silo.name}</span>
                    <span className="font-mono-tabular text-[#535E58]">{silo.stockMT}/{silo.capacityMT} MT</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2EFE8]">
                    <div className="h-full rounded-full bg-[#5C6B57]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </TerminalCard>
      </div>

      {/* Supplier Lead-Time Tracking */}
      <TerminalCard title="Qualified Supplier Lead-Time & Reliability Matrix" subtitle="Sample domestic and maritime supply partners">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Supplier</th>
                <th className="py-2 pr-3">Origin</th>
                <th className="py-2 pr-3 text-right">Lead Time</th>
                <th className="py-2 pr-3 text-right">On-Time Reliability</th>
                <th className="py-2 pr-3 text-right">Min Lot</th>
                <th className="py-2 text-right">Contract Benchmark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D8]">
              {(inventory.suppliers || []).map((sup) => (
                <tr key={sup.id} className="hover:bg-[#FAF9F5]">
                  <td className="py-2.5 pr-3 font-mono-tabular text-[#535E58]">{sup.id}</td>
                  <td className="py-2.5 pr-3 font-medium text-[#1C2420]">{sup.name}</td>
                  <td className="py-2.5 pr-3">{sup.origin}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular font-semibold">{sup.leadTimeDays} days</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{sup.reliabilityPct}%</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{sup.minLotMT} MT</td>
                  <td className="py-2.5 text-right font-mono-tabular font-semibold">{formatINR(sup.activeContractPriceUSD)}/MT</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TerminalCard>
    </div>
  );
}
