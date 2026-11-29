import React, { useMemo, useState } from 'react';
import { Download, Printer, Search, FileJson } from 'lucide-react';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatINRCompact } from './ui/TerminalUI';

export default function ReportsAnalyticsView({ records, optimization, forecast30, fxConfig }) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchQuery = !q || r.id.toLowerCase().includes(q) || r.supplier.toLowerCase().includes(q) || r.grade.toLowerCase().includes(q);
      const matchSource = sourceFilter === 'All' || r.source === sourceFilter;
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;
      return matchQuery && matchSource && matchStatus;
    });
  }, [records, search, sourceFilter, statusFilter]);

  const totals = useMemo(() => {
    const vol = filtered.reduce((acc, r) => acc + r.quantityMT, 0);
    const spend = filtered.reduce((acc, r) => acc + r.landedCostUSD, 0);
    return {
      volume: vol,
      spend,
      weightedAvg: vol ? spend / vol : 0,
    };
  }, [filtered]);

  const exportCsv = () => {
    const headers = ['PO_ID', 'Date', 'Supplier', 'Channel', 'Quantity_MT', 'Currency', 'Unit_Landed_INR', 'Total_Landed_INR', 'Lead_Time_Days', 'Status', 'Sample_Data'];
    const rows = filtered.map((r) => [
      r.id,
      r.date,
      `"${r.supplier}"`,
      r.source,
      r.quantityMT,
      'INR',
      r.unitPriceUSD,
      r.landedCostUSD,
      r.leadTimeDays,
      r.status,
      'TRUE',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soypro-ai-procurement-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportDecisionBriefJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      currency: 'INR',
      locale: 'en-IN',
      fxConfig,
      disclaimer: 'SAMPLE DEMONSTRATION DATA ONLY — NOT ACTUAL ABT-CPD OPERATIONAL RECORDS',
      forecast30Summary: {
        domesticEndPriceINR: forecast30?.domestic?.horizonEndPrice,
        intlEndPriceINR: forecast30?.international?.horizonEndPrice,
      },
      optimizationPlan: optimization,
      filteredProcurementLedger: filtered,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soypro-ai-decision-brief-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Reports & Analytics</h1>
          <p className="text-xs text-[#535E58]">
            Searchable procurement ledger, spend analytics, and exportable executive procurement briefs.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3 py-2 text-xs font-semibold text-[#F8F6F1] hover:bg-[#143326]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={exportDecisionBriefJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-semibold text-[#1C2420] hover:bg-[#F2EFE8]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#5C6B57]" />
            Export Decision Brief (JSON)
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-semibold text-[#1C2420] hover:bg-[#F2EFE8]"
          >
            <Printer className="h-3.5 w-3.5 text-[#5C6B57]" />
            Print Report
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Filtered Volume" value={`${totals.volume.toLocaleString('en-IN')} MT`} subtext={`${filtered.length} purchase orders`} />
        <KpiCard label="Cumulative Landed Spend" value={formatINRCompact(totals.spend)} subtext="Sample historical commitment (INR)" />
        <KpiCard label="Weighted Avg Cost" value={`${formatINR(totals.weightedAvg)}/MT`} subtext="Blended landed rate (₹)" statusTone="positive" />
      </div>

      <TerminalCard
        title="Procurement Ledger (Sample Records)"
        subtitle="Filter by channel, delivery status, or PO identifier"
        action={
          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#535E58]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PO or supplier..."
                className="rounded border border-[#E4E0D8] bg-[#FAF9F5] py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 text-xs"
            >
              <option value="All">All Channels</option>
              <option value="Domestic">Domestic</option>
              <option value="International">International</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Delivered">Delivered</option>
              <option value="In Transit">In Transit</option>
              <option value="Scheduled">Scheduled</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                <th className="py-2 pr-3">PO ID</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Supplier</th>
                <th className="py-2 pr-3">Channel</th>
                <th className="py-2 pr-3">Grade</th>
                <th className="py-2 pr-3 text-right">Qty (MT)</th>
                <th className="py-2 pr-3 text-right">Lead</th>
                <th className="py-2 pr-3 text-right">Landed ₹/MT</th>
                <th className="py-2 pr-3 text-right">Total Spend</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D8]">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#FAF9F5]">
                  <td className="py-2.5 pr-3 font-mono-tabular font-semibold">{rec.id}</td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[#535E58]">{rec.date}</td>
                  <td className="py-2.5 pr-3 font-medium">{rec.supplier}</td>
                  <td className="py-2.5 pr-3">{rec.source}</td>
                  <td className="py-2.5 pr-3 text-[#535E58]">{rec.grade}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{rec.quantityMT.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{rec.leadTimeDays}d</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular">{formatINR(rec.unitPriceUSD)}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-tabular font-semibold">{formatINRCompact(rec.landedCostUSD)}</td>
                  <td className="py-2.5 text-right"><StatusPill status={rec.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TerminalCard>
    </div>
  );
}
