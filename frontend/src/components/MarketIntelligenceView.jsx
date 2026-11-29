import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { PlusCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { KpiCard, TerminalCard, formatINR, formatAxisINR } from './ui/TerminalUI';
import { DEFAULT_FX_CONFIG, convertToINR } from '../utils/currency';

export default function MarketIntelligenceView({ prices, fxConfig = DEFAULT_FX_CONFIG, onAddMarketEntry }) {
  const [lookback, setLookback] = useState(180);
  const latest = prices[prices.length - 1] || {};

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    domesticPrice: String(latest.domesticPrice || 528.4),
    intlCurrency: 'INR',
    internationalFobPrice: String(latest.internationalFobPrice || 448.0),
    oceanFreight: String(latest.oceanFreight || 34.0),
    importDutyPct: String(latest.importDutyPct || 5.5),
    portAndHaulage: String(latest.portAndHaulage || 28.5),
  });
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredPrices = useMemo(() => prices.slice(-lookback), [prices, lookback]);

  // Seasonal & cyclical monthly average breakdown
  const monthlySeasonality = useMemo(() => {
    const buckets = {};
    prices.forEach((p) => {
      const ym = p.date.slice(0, 7);
      if (!buckets[ym]) buckets[ym] = { month: ym, domSum: 0, intlSum: 0, count: 0 };
      buckets[ym].domSum += p.domesticPrice;
      buckets[ym].intlSum += p.internationalLandedPrice;
      buckets[ym].count += 1;
    });
    return Object.values(buckets).map((b) => ({
      month: b.month,
      domesticAvg: Number((b.domSum / b.count).toFixed(2)),
      intlAvg: Number((b.intlSum / b.count).toFixed(2)),
      spread: Number(((b.domSum - b.intlSum) / b.count).toFixed(2)),
    }));
  }, [prices]);

  const stats = useMemo(() => {
    if (filteredPrices.length === 0) return {};
    const domVals = filteredPrices.map((p) => p.domesticPrice);
    const intlVals = filteredPrices.map((p) => p.internationalLandedPrice);
    const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const domMean = mean(domVals);
    const domStd = Math.sqrt(mean(domVals.map((v) => (v - domMean) ** 2)));
    const rawSpread = latest.domesticPrice - latest.internationalLandedPrice;
    return {
      domHigh: formatINR(Math.max(...domVals)),
      domLow: formatINR(Math.min(...domVals)),
      intlLow: formatINR(Math.min(...intlVals)),
      spreadFormatted: `${rawSpread >= 0 ? '+' : '-'}${formatINR(Math.abs(rawSpread))}/MT`,
      volatilityPct: ((domStd / domMean) * 100).toFixed(2),
    };
  }, [filteredPrices, latest]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    const dPrice = Number(form.domesticPrice);
    const fPrice = Number(form.internationalFobPrice);
    const freight = Number(form.oceanFreight);
    const duty = Number(form.importDutyPct);
    const port = Number(form.portAndHaulage);

    if (!form.date) {
      setError('Observation date is required.');
      return;
    }
    if (dPrice <= 0 || fPrice <= 0 || Number.isNaN(dPrice) || Number.isNaN(fPrice)) {
      setError('Domestic spot and International FOB prices must be positive numbers.');
      return;
    }
    if (freight < 0 || duty < 0 || duty > 100 || port < 0) {
      setError('Freight/port costs must be non-negative and import duty must be between 0% and 100%.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddMarketEntry({
        date: form.date,
        domesticPrice: dPrice,
        internationalFobPrice: fPrice,
        oceanFreight: freight,
        importDutyPct: duty,
        portAndHaulage: port,
        sourceCurrency: form.intlCurrency,
        fxRate: form.intlCurrency === 'EUR' ? fxConfig.eurToInrRate : fxConfig.usdToInrRate,
      });
      setSavedMsg(
        form.intlCurrency === 'INR'
          ? `Market quote for ${form.date} saved in INR and KPIs recalculated.`
          : `Market quote for ${form.date} converted from ${form.intlCurrency} @ ₹${
              form.intlCurrency === 'EUR' ? fxConfig.eurToInrRate : fxConfig.usdToInrRate
            } and saved in INR.`
      );
    } catch (err) {
      setError(err.message || 'Unable to save market entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Market Intelligence</h1>
          <p className="text-xs text-[#535E58]">
            Domestic vs. international benchmark tracking, seasonal crush cycles, and manual market-data updates.
          </p>
        </div>
        <div className="inline-flex rounded-md border border-[#E4E0D8] bg-white p-0.5 text-xs">
          {[30, 90, 180, 365].map((d) => (
            <button
              key={d}
              onClick={() => setLookback(d)}
              className={`rounded px-2.5 py-1 font-mono-tabular font-medium ${
                lookback === d ? 'bg-[#1B4332] text-[#F8F6F1]' : 'text-[#535E58] hover:text-[#1C2420]'
              }`}
            >
              {d === 365 ? '1Y' : `${d}D`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Current Spot Spread" value={stats.spreadFormatted} subtext="Domestic minus Intl Landed (INR)" statusTone="warning" />
        <KpiCard label={`${lookback}D Domestic Range`} value={`${stats.domLow}–${stats.domHigh}`} subtext="Period Min / Max (₹/MT)" />
        <KpiCard label="Period Volatility (Std Dev)" value={`${stats.volatilityPct}%`} subtext="Coefficient of variation" />
        <KpiCard label="Lowest Intl Landed" value={`${stats.intlLow}/MT`} subtext="Best import window observed" statusTone="positive" />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <TerminalCard
          title="Historical Price & Spread Monitoring"
          subtitle={`Showing ${filteredPrices.length} daily sample observations (INR/MT)`}
          className="lg:col-span-8"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredPrices} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#535E58' }} minTickGap={28} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} formatter={(v) => formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="domesticPrice" name="Domestic Spot (₹/MT)" stroke="#1B4332" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="internationalLandedPrice" name="Intl Landed (₹/MT)" stroke="#B45309" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="internationalFobPrice" name="Intl FOB (₹/MT)" stroke="#5C6B57" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>

        {/* Manual Market-Data Updates */}
        <TerminalCard
          title="Manual Market-Data Update"
          subtitle="Record spot & international quotes (auto-converts USD/EUR to INR)"
          className="lg:col-span-4"
        >
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-[#535E58]">Quote Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Intl Quote Currency</label>
                <select
                  value={form.intlCurrency}
                  onChange={(e) => setForm({ ...form, intlCurrency: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 font-mono-tabular focus:border-[#1B4332] focus:outline-none"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($) → INR</option>
                  <option value="EUR">EUR (€) → INR</option>
                </select>
              </div>
            </div>

            {form.intlCurrency !== 'INR' && (
              <div className="rounded border border-[#1B4332]/25 bg-[#1B4332]/[0.05] px-2.5 py-1.5 text-[11px] text-[#1B4332]">
                FX Rate: 1 {form.intlCurrency} = ₹{form.intlCurrency === 'EUR' ? fxConfig.eurToInrRate : fxConfig.usdToInrRate} ({fxConfig.source}, updated {fxConfig.updatedAt}) · Converted FOB:{' '}
                <strong className="font-mono-tabular">
                  {formatINR(convertToINR(form.internationalFobPrice, form.intlCurrency, fxConfig))}
                </strong>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-[#535E58]">Domestic (₹/MT)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.domesticPrice}
                  onChange={(e) => setForm({ ...form, domesticPrice: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Intl FOB ({form.intlCurrency}/MT)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.internationalFobPrice}
                  onChange={(e) => setForm({ ...form, internationalFobPrice: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-medium text-[#535E58]">Freight ({form.intlCurrency})</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.oceanFreight}
                  onChange={(e) => setForm({ ...form, oceanFreight: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Duty (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.importDutyPct}
                  onChange={(e) => setForm({ ...form, importDutyPct: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-[#535E58]">Port/Inland (₹)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.portAndHaulage}
                  onChange={(e) => setForm({ ...form, portAndHaulage: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1.5 font-mono-tabular"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-1.5 rounded border border-[#991B1B]/30 bg-[#991B1B]/10 px-2.5 py-1.5 text-[11px] text-[#991B1B]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}
            {savedMsg && (
              <div className="flex items-center gap-1.5 rounded border border-[#1B4332]/30 bg-[#1B4332]/10 px-2.5 py-1.5 text-[11px] text-[#1B4332]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {savedMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1B4332] px-3 py-2 font-semibold text-[#F8F6F1] hover:bg-[#143326] disabled:opacity-60"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              {submitting ? 'Updating Model...' : 'Publish Market Quote'}
            </button>
          </form>
        </TerminalCard>
      </div>

      {/* Seasonal & Cyclical Trend Identification */}
      <TerminalCard
        title="Seasonal & Cyclical Monthly Averages"
        subtitle="Monthly mean price levels and domestic-import arbitrage spread (₹/MT)"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySeasonality} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#535E58' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
              <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} formatter={(v) => formatINR(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="domesticAvg" name="Domestic Monthly Mean" fill="#1B4332" radius={[3, 3, 0, 0]} />
              <Bar dataKey="intlAvg" name="Intl Landed Monthly Mean" fill="#D97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </TerminalCard>
    </div>
  );
}
