import React, { useState } from 'react';
import { RefreshCw, Server, ShieldCheck, IndianRupee } from 'lucide-react';
import { StatusPill, TerminalCard, formatINR } from './ui/TerminalUI';
import { DEFAULT_FX_CONFIG } from '../utils/currency';

export default function SettingsView({
  connectedToApi,
  storeMode,
  fxConfig = DEFAULT_FX_CONFIG,
  onUpdateFxConfig,
  onResetDemo,
}) {
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState('');
  const [usdRate, setUsdRate] = useState(String(fxConfig.usdToInrRate));
  const [fxSource, setFxSource] = useState(fxConfig.source);
  const [fxMsg, setFxMsg] = useState('');

  const handleReset = async () => {
    setResetting(true);
    setMsg('');
    await onResetDemo();
    setResetting(false);
    setMsg('Demonstration dataset restored to factory baseline.');
  };

  const handleSaveFx = async (e) => {
    e.preventDefault();
    const rate = Number(usdRate);
    if (Number.isNaN(rate) || rate <= 0) {
      setFxMsg('Please enter a valid positive USD/INR exchange rate.');
      return;
    }
    await onUpdateFxConfig({
      usdToInrRate: rate,
      source: fxSource.trim() || DEFAULT_FX_CONFIG.source,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setFxMsg('Exchange rate reference updated.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Settings & Architecture</h1>
        <p className="text-xs text-[#535E58]">
          INR currency & FX configuration, service diagnostics, and demonstration data controls.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <TerminalCard title="Currency & Foreign Exchange Configuration" subtitle="en-IN Indian Rupee formatting and international quote conversion">
          <form onSubmit={handleSaveFx} className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded border border-[#E4E0D8] bg-[#FAF9F5] px-3 py-2">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-[#1B4332]" />
                <span className="font-medium text-[#1C2420]">Display Currency & Locale</span>
              </div>
              <span className="font-mono-tabular font-semibold text-[#1B4332]">INR (₹) · en-IN ({formatINR(125000)})</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#535E58]">USD → INR Reference Rate</label>
                <input
                  type="number"
                  step="0.05"
                  value={usdRate}
                  onChange={(e) => setUsdRate(e.target.value)}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Last Updated Date</label>
                <input
                  type="text"
                  readOnly
                  value={fxConfig.updatedAt}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#F2EFE8] px-2.5 py-1.5 font-mono-tabular text-[#535E58]"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#535E58]">Exchange-Rate Source</label>
              <input
                type="text"
                value={fxSource}
                onChange={(e) => setFxSource(e.target.value)}
                className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5"
              />
            </div>

            <button
              type="submit"
              className="rounded-md bg-[#1B4332] px-3.5 py-2 font-semibold text-[#F8F6F1] hover:bg-[#143326]"
            >
              Update FX Reference
            </button>
            {fxMsg && <p className="font-medium text-[#1B4332]">{fxMsg}</p>}
          </form>
        </TerminalCard>

        <TerminalCard title="Service & Solver Diagnostics" subtitle="Modular separation of frontend, API, ML, and LP layers">
          <div className="divide-y divide-[#E4E0D8] text-xs">
            <div className="flex items-center justify-between py-2.5">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-[#1B4332]" />
                <span className="font-medium">Express.js REST Gateway</span>
              </div>
              <StatusPill status={connectedToApi ? 'Healthy' : 'Watch'} />
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>Data Persistence Mode</span>
              <span className="font-mono-tabular font-semibold text-[#1C2420]">{storeMode}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>Python Forecasting Engine</span>
              <span className="font-mono-tabular text-[#535E58]">Pandas + Scikit-learn Ridge Harmonic</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>Procurement LP Optimizer</span>
              <span className="font-mono-tabular text-[#535E58]">SciPy HiGHS / OR-Tools Compatible</span>
            </div>
          </div>
        </TerminalCard>

        <TerminalCard title="Demonstration Workspace Controls" subtitle="ABT-CPD Sample Data Governance" className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#535E58]">
            <div className="flex max-w-2xl items-start gap-2 rounded border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
              <p>
                SoyPro AI operates strictly on synthetic demonstration data in this workspace. Simulated quotes, forecasts, and LP allocations must never be interpreted as live ABT-CPD financial commitments.
              </p>
            </div>
            <div>
              <button
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E0D8] bg-white px-3.5 py-2 font-semibold text-[#1C2420] hover:bg-[#F2EFE8]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
                {resetting ? 'Restoring...' : 'Reset Sample Dataset'}
              </button>
              {msg && <p className="mt-1 font-medium text-[#1B4332]">{msg}</p>}
            </div>
          </div>
        </TerminalCard>
      </div>
    </div>
  );
}
