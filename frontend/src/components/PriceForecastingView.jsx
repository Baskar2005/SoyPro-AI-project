import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Sparkles, RefreshCw } from 'lucide-react';
import { fetchForecast } from '../services/apiClient';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatAxisINR } from './ui/TerminalUI';

export default function PriceForecastingView({ prices, initialForecast30 }) {
  const [horizonDays, setHorizonDays] = useState(30);
  const [forecast, setForecast] = useState(initialForecast30);
  const [marketFocus, setMarketFocus] = useState('both');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (horizonDays === 30 && initialForecast30) {
      setForecast(initialForecast30);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchForecast(horizonDays, prices)
      .then((res) => {
        if (!cancelled) setForecast(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [horizonDays, prices, initialForecast30]);

  const chartData = useMemo(() => {
    const actualTail = prices.slice(-45).map((p) => ({
      date: p.date.slice(5),
      domesticActual: p.domesticPrice,
      intlActual: p.internationalLandedPrice,
    }));

    const domPts = forecast?.domestic?.points || [];
    const intlPts = forecast?.international?.points || [];

    if (actualTail.length > 0 && domPts.length > 0) {
      const last = actualTail[actualTail.length - 1];
      last.domesticForecast = last.domesticActual;
      last.intlForecast = last.intlActual;
      last.domCI80 = [last.domesticActual, last.domesticActual];
      last.domCI95 = [last.domesticActual, last.domesticActual];
    }

    const futureRows = domPts.map((pt, idx) => ({
      date: pt.date.slice(5),
      domesticForecast: pt.predicted,
      intlForecast: intlPts[idx]?.predicted,
      domCI80: [pt.lower80, pt.upper80],
      domCI95: [pt.lower95, pt.upper95],
    }));

    return [...actualTail, ...futureRows];
  }, [prices, forecast]);

  const splitDate = prices[prices.length - 1]?.date?.slice(5);
  const dom = forecast?.domestic || {};
  const intl = forecast?.international || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">AI Price Forecasting</h1>
          <p className="text-xs text-[#535E58]">
            Short-term and medium-term soybean price curves distinguishing actual observations from ML confidence bands.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E4E0D8] bg-white p-0.5 text-xs">
            {[
              { label: '14D Short', value: 14 },
              { label: '30D Short', value: 30 },
              { label: '60D Medium', value: 60 },
              { label: '90D Medium', value: 90 },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => setHorizonDays(opt.value)}
                className={`rounded px-2.5 py-1 font-mono-tabular font-medium ${
                  horizonDays === opt.value ? 'bg-[#1B4332] text-[#F8F6F1]' : 'text-[#535E58] hover:text-[#1C2420]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter market series"
            value={marketFocus}
            onChange={(e) => setMarketFocus(e.target.value)}
            className="rounded-md border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C2420]"
          >
            <option value="both">Domestic + International</option>
            <option value="domestic">Domestic Only</option>
            <option value="international">International Only</option>
          </select>
        </div>
      </div>

      {/* Forecast Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={`Domestic ${horizonDays}D Target`}
          value={`${formatINR(dom.horizonEndPrice)}/MT`}
          subtext={`Current: ${formatINR(dom.currentPrice)}/MT`}
          delta={dom.projectedChangePct}
          statusTone={dom.direction === 'BULLISH' ? 'warning' : 'positive'}
          icon={Sparkles}
        />
        <KpiCard
          label={`Intl Landed ${horizonDays}D Target`}
          value={`${formatINR(intl.horizonEndPrice)}/MT`}
          subtext={`Current: ${formatINR(intl.currentPrice)}/MT`}
          delta={intl.projectedChangePct}
          statusTone={intl.direction === 'BULLISH' ? 'warning' : 'positive'}
        />
        <KpiCard
          label="80% Confidence Spread"
          value={
            dom.points?.length
              ? `${formatINR(dom.points[dom.points.length - 1].lower80)}–${formatINR(dom.points[dom.points.length - 1].upper80)}`
              : '—'
          }
          subtext="Domestic terminal horizon interval"
        />
        <div className="flex flex-col justify-between rounded-lg border border-[#E4E0D8] bg-white p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">Movement Signals</span>
          <div className="mt-2 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#535E58]">Domestic Signal</span>
              <StatusPill status={dom.direction || 'NEUTRAL'} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#535E58]">Intl Signal</span>
              <StatusPill status={intl.direction || 'NEUTRAL'} />
            </div>
          </div>
          <div className="mt-2 font-mono-tabular text-[11px] text-[#5C6B57]">
            {dom.modelMetrics?.algorithm || 'Ridge Seasonal-Harmonic'}
          </div>
        </div>
      </div>

      {/* Main Forecast Chart */}
      <TerminalCard
        title={`${horizonDays}-Day Forward Curve & Confidence Intervals`}
        subtitle="Vertical divider marks last observed market close · Shaded regions indicate 80% and 95% confidence bands"
        action={
          loading && (
            <span className="inline-flex items-center gap-1 text-xs text-[#5C6B57]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Recomputing...
            </span>
          )
        }
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#535E58' }} minTickGap={22} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }}
                formatter={(v, name) => [Array.isArray(v) ? `${formatINR(v[0])} – ${formatINR(v[1])}` : formatINR(v), name]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {splitDate && <ReferenceLine x={splitDate} stroke="#535E58" strokeDasharray="3 3" label={{ value: 'Forecast Start', fontSize: 10, fill: '#535E58' }} />}

              <Area
                type="monotone"
                dataKey="domCI95"
                name="Domestic 95% CI"
                stroke="none"
                fill="#1B4332"
                fillOpacity={marketFocus === 'international' ? 0 : 0.07}
                hide={marketFocus === 'international'}
              />
              <Area
                type="monotone"
                dataKey="domCI80"
                name="Domestic 80% CI"
                stroke="none"
                fill="#1B4332"
                fillOpacity={marketFocus === 'international' ? 0 : 0.14}
                hide={marketFocus === 'international'}
              />
              <Line
                type="monotone"
                dataKey="domesticActual"
                name="Domestic Actual"
                stroke="#1B4332"
                strokeWidth={2.2}
                dot={false}
                hide={marketFocus === 'international'}
              />
              <Line
                type="monotone"
                dataKey="domesticForecast"
                name="Domestic Forecast"
                stroke="#1B4332"
                strokeWidth={2.2}
                strokeDasharray="5 4"
                dot={false}
                hide={marketFocus === 'international'}
              />

              <Line
                type="monotone"
                dataKey="intlActual"
                name="Intl Landed Actual"
                stroke="#B45309"
                strokeWidth={2}
                dot={false}
                hide={marketFocus === 'domestic'}
              />
              <Line
                type="monotone"
                dataKey="intlForecast"
                name="Intl Landed Forecast"
                stroke="#B45309"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                hide={marketFocus === 'domestic'}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </TerminalCard>

      {/* Milestone Forecast Checkpoints Table */}
      <TerminalCard title="Forecast Milestone Checkpoints" subtitle="Projected price quantiles at key procurement horizons">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                <th className="py-2 pr-3">Horizon Date</th>
                <th className="py-2 pr-3 text-right">Domestic Point</th>
                <th className="py-2 pr-3 text-right">Domestic 80% Band</th>
                <th className="py-2 pr-3 text-right">Domestic 95% Band</th>
                <th className="py-2 pr-3 text-right">Intl Landed Point</th>
                <th className="py-2 text-right">Projected Spread</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D8]">
              {(dom.points || [])
                .filter((_, idx) => idx === 6 || idx === 13 || idx === 29 || idx === 44 || idx === 59 || idx === (dom.points.length - 1))
                .map((pt, i, arr) => {
                  // Deduplicate if horizon ends on an existing checkpoint
                  if (i > 0 && pt.date === arr[i - 1].date) return null;
                  const origIdx = dom.points.findIndex((p) => p.date === pt.date);
                  const intlPt = intl.points?.[origIdx] || {};
                  const spreadNum = pt.predicted - (intlPt.predicted || 0);
                  const spreadFormatted = `${spreadNum >= 0 ? '+' : '-'}${formatINR(Math.abs(spreadNum))}/MT`;
                  return (
                    <tr key={pt.date} className="hover:bg-[#FAF9F5]">
                      <td className="py-2 pr-3 font-mono-tabular font-semibold">{pt.date} (D+{origIdx + 1})</td>
                      <td className="py-2 pr-3 text-right font-mono-tabular font-semibold text-[#1B4332]">{formatINR(pt.predicted)}</td>
                      <td className="py-2 pr-3 text-right font-mono-tabular text-[#535E58]">{formatINR(pt.lower80)} – {formatINR(pt.upper80)}</td>
                      <td className="py-2 pr-3 text-right font-mono-tabular text-[#535E58]">{formatINR(pt.lower95)} – {formatINR(pt.upper95)}</td>
                      <td className="py-2 pr-3 text-right font-mono-tabular font-semibold text-[#B45309]">{formatINR(intlPt.predicted)}</td>
                      <td className="py-2 text-right font-mono-tabular font-medium text-[#1C2420]">{spreadFormatted}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </TerminalCard>
    </div>
  );
}
