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
import { CheckCircle2, Scale, RefreshCw } from 'lucide-react';
import { KpiCard, StatusPill, TerminalCard, formatINR, formatINRCompact, formatAxisINR } from './ui/TerminalUI';
import { DEFAULT_FX_CONFIG, convertToINR } from '../utils/currency';

export default function SourcingComparisonView({ prices, fxConfig = DEFAULT_FX_CONFIG }) {
  const latest = prices[prices.length - 1] || {};

  const [intlQuoteCurrency, setIntlQuoteCurrency] = useState('INR');
  const [customFxRate, setCustomFxRate] = useState(fxConfig.usdToInrRate);

  const [inputs, setInputs] = useState({
    orderVolumeMT: 1500,
    domesticSpotINR: latest.domesticPrice || 528.4,
    domesticTransportINR: 14.0,
    domesticHandlingINR: 4.5,
    intlFobQuote: latest.internationalFobPrice || 448.0,
    oceanFreightQuote: latest.oceanFreight || 34.0,
    marineInsurancePct: 0.45,
    importDutyPct: latest.importDutyPct || 5.5,
    portClearingINR: 12.5,
    inlandHaulageINR: 16.0,
  });

  const handleCurrencyChange = (nextCurrency) => {
    setIntlQuoteCurrency(nextCurrency);
    if (nextCurrency === 'USD') {
      setCustomFxRate(fxConfig.usdToInrRate);
      // Convert current INR display inputs into equivalent USD for immediate intuitive editing
      setInputs((prev) => ({
        ...prev,
        intlFobQuote: Number((prev.intlFobQuote / fxConfig.usdToInrRate).toFixed(2)),
        oceanFreightQuote: Number((prev.oceanFreightQuote / fxConfig.usdToInrRate).toFixed(2)),
      }));
    } else if (nextCurrency === 'EUR') {
      setCustomFxRate(fxConfig.eurToInrRate);
      setInputs((prev) => ({
        ...prev,
        intlFobQuote: Number((prev.intlFobQuote / fxConfig.eurToInrRate).toFixed(2)),
        oceanFreightQuote: Number((prev.oceanFreightQuote / fxConfig.eurToInrRate).toFixed(2)),
      }));
    } else {
      // Switching back to INR preserves exact INR-converted numeric amounts
      setInputs((prev) => ({
        ...prev,
        intlFobQuote: Number((prev.intlFobQuote * customFxRate).toFixed(2)),
        oceanFreightQuote: Number((prev.oceanFreightQuote * customFxRate).toFixed(2)),
      }));
    }
  };

  const calc = useMemo(() => {
    const domBase = inputs.domesticSpotINR;
    const domLogistics = inputs.domesticTransportINR + inputs.domesticHandlingINR;
    const domLanded = domBase + domLogistics;

    const effectiveFx = { usdToInrRate: customFxRate, eurToInrRate: customFxRate };
    const intlFobINR = convertToINR(inputs.intlFobQuote, intlQuoteCurrency, effectiveFx);
    const oceanFreightINR = convertToINR(inputs.oceanFreightQuote, intlQuoteCurrency, effectiveFx);

    const insuranceINR = intlFobINR * (inputs.marineInsurancePct / 100);
    const cifINR = intlFobINR + oceanFreightINR + insuranceINR;
    const dutyINR = cifINR * (inputs.importDutyPct / 100);
    const portAndInlandINR = inputs.portClearingINR + inputs.inlandHaulageINR;
    const intlLanded = cifINR + dutyINR + portAndInlandINR;

    const savingsPerMT = domLanded - intlLanded;
    const preferable = savingsPerMT >= 0 ? 'International Import' : 'Domestic Procurement';
    const totalDelta = Math.abs(savingsPerMT) * inputs.orderVolumeMT;

    const stackedChart = [
      {
        channel: 'Domestic Channel',
        'Base Commodity': Number(domBase.toFixed(2)),
        'Freight & Transit': Number(inputs.domesticTransportINR.toFixed(2)),
        'Duty & Insurance': 0,
        'Port / Handling': Number(inputs.domesticHandlingINR.toFixed(2)),
      },
      {
        channel: 'International Import',
        'Base Commodity': Number(intlFobINR.toFixed(2)),
        'Freight & Transit': Number((oceanFreightINR + inputs.inlandHaulageINR).toFixed(2)),
        'Duty & Insurance': Number((dutyINR + insuranceINR).toFixed(2)),
        'Port / Handling': Number(inputs.portClearingINR.toFixed(2)),
      },
    ];

    return {
      domLanded: Number(domLanded.toFixed(2)),
      intlLanded: Number(intlLanded.toFixed(2)),
      intlFobINR: Number(intlFobINR.toFixed(2)),
      oceanFreightINR: Number(oceanFreightINR.toFixed(2)),
      cifINR: Number(cifINR.toFixed(2)),
      savingsPerMT: Number(savingsPerMT.toFixed(2)),
      preferable,
      totalDelta: Number(totalDelta.toFixed(2)),
      stackedChart,
    };
  }, [inputs, intlQuoteCurrency, customFxRate]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1C2420]">Sourcing Comparison (INR)</h1>
        <p className="text-xs text-[#535E58]">
          Total landed-cost parity calculator in Indian Rupees (₹) comparing domestic purchases against international CIF + import duty + haulage.
        </p>
      </div>

      {/* Explicit FX Reference Identification Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E4E0D8] bg-white px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 text-[#1B4332]" />
          <span>
            <strong>FX Conversion Basis:</strong> 1 {intlQuoteCurrency === 'INR' ? 'USD' : intlQuoteCurrency} ={' '}
            <span className="font-mono-tabular font-semibold text-[#1B4332]">
              {formatINR(intlQuoteCurrency === 'INR' ? fxConfig.usdToInrRate : customFxRate)}
            </span>{' '}
            · Source: <span className="font-medium">{fxConfig.source}</span> · Updated:{' '}
            <span className="font-mono-tabular">{fxConfig.updatedAt}</span>
          </span>
        </div>
        <span className="font-mono-tabular text-[11px] text-[#5C6B57]">
          All comparisons normalized to INR (en-IN)
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Domestic Landed Cost" value={`${formatINR(calc.domLanded)}/MT`} subtext={`Lot: ${formatINRCompact(calc.domLanded * inputs.orderVolumeMT)}`} />
        <KpiCard label="International Landed Cost" value={`${formatINR(calc.intlLanded)}/MT`} subtext={`CIF ${formatINR(calc.cifINR)} + Duty/Port`} statusTone="positive" />
        <KpiCard
          label="Net Landed Advantage"
          value={`${calc.savingsPerMT >= 0 ? '+' : '-'}${formatINR(Math.abs(calc.savingsPerMT))}/MT`}
          subtext={`Total lot impact: ${formatINRCompact(calc.totalDelta)}`}
          statusTone={calc.savingsPerMT >= 0 ? 'positive' : 'warning'}
          icon={Scale}
        />
        <div className="flex flex-col justify-between rounded-lg border border-[#1B4332]/25 bg-[#1B4332]/[0.04] p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">Economical Recommendation</span>
          <div className="mt-1 flex items-center gap-1.5 text-base font-bold text-[#1C2420]">
            <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
            {calc.preferable}
          </div>
          <span className="mt-1 text-xs text-[#535E58]">
            Based on {inputs.orderVolumeMT.toLocaleString('en-IN')} MT lot sizing
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Cost Structure Inputs */}
        <TerminalCard title="Landed-Cost Parameters" subtitle="Adjust duty, freight, FX quote currency, and spot rates" className="lg:col-span-5">
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-[#535E58]">Order Lot Volume (MT)</label>
              <input
                type="number"
                value={inputs.orderVolumeMT}
                onChange={(e) => setInputs({ ...inputs, orderVolumeMT: Math.max(1, Number(e.target.value)) })}
                className="mt-1 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 font-mono-tabular"
              />
            </div>

            <div className="rounded border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#1C2420]">Domestic Cost Stack (INR)</div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-[#535E58]">Spot (₹/MT)</label>
                  <input type="number" step="0.5" value={inputs.domesticSpotINR} onChange={(e) => setInputs({ ...inputs, domesticSpotINR: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Trucking (₹)</label>
                  <input type="number" step="0.5" value={inputs.domesticTransportINR} onChange={(e) => setInputs({ ...inputs, domesticTransportINR: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Grading (₹)</label>
                  <input type="number" step="0.5" value={inputs.domesticHandlingINR} onChange={(e) => setInputs({ ...inputs, domesticHandlingINR: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
              </div>
            </div>

            <div className="rounded border border-[#E4E0D8] bg-[#FAF9F5] p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">International Import Stack</span>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="International quote currency"
                    value={intlQuoteCurrency}
                    onChange={(e) => handleCurrencyChange(e.target.value)}
                    className="rounded border border-[#E4E0D8] bg-white px-2 py-0.5 font-mono-tabular text-[11px]"
                  >
                    <option value="INR">Quoted in INR (₹)</option>
                    <option value="USD">Quoted in USD ($)</option>
                    <option value="EUR">Quoted in EUR (€)</option>
                  </select>
                </div>
              </div>

              {intlQuoteCurrency !== 'INR' && (
                <div className="mb-2 grid grid-cols-2 gap-2 rounded border border-[#1B4332]/20 bg-white p-2 text-[11px]">
                  <div>
                    <label className="block text-[#535E58]">FX Rate (1 {intlQuoteCurrency} → ₹)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={customFxRate}
                      onChange={(e) => setCustomFxRate(Math.max(0.01, Number(e.target.value)))}
                      className="mt-0.5 w-full rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2 py-1 font-mono-tabular"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <span className="text-[#535E58]">Converted FOB</span>
                    <span className="font-mono-tabular font-semibold text-[#1B4332]">{formatINR(calc.intlFobINR)}/MT</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-[#535E58]">FOB ({intlQuoteCurrency}/MT)</label>
                  <input type="number" step="0.5" value={inputs.intlFobQuote} onChange={(e) => setInputs({ ...inputs, intlFobQuote: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Ocean Frt ({intlQuoteCurrency})</label>
                  <input type="number" step="0.5" value={inputs.oceanFreightQuote} onChange={(e) => setInputs({ ...inputs, oceanFreightQuote: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Duty (%)</label>
                  <input type="number" step="0.1" value={inputs.importDutyPct} onChange={(e) => setInputs({ ...inputs, importDutyPct: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Insure (%)</label>
                  <input type="number" step="0.05" value={inputs.marineInsurancePct} onChange={(e) => setInputs({ ...inputs, marineInsurancePct: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Port Fees (₹)</label>
                  <input type="number" step="0.5" value={inputs.portClearingINR} onChange={(e) => setInputs({ ...inputs, portClearingINR: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#535E58]">Inland (₹)</label>
                  <input type="number" step="0.5" value={inputs.inlandHaulageINR} onChange={(e) => setInputs({ ...inputs, inlandHaulageINR: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#E4E0D8] bg-white px-2 py-1 font-mono-tabular" />
                </div>
              </div>
            </div>
          </div>
        </TerminalCard>

        {/* Stacked Cost Breakdown Chart */}
        <TerminalCard
          title="Landed Cost Component Breakdown (₹/MT)"
          subtitle="Side-by-side waterfall comparison normalized in INR"
          action={<StatusPill status={calc.savingsPerMT >= 0 ? 'Optimal' : 'Watch'} />}
          className="lg:col-span-7"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calc.stackedChart} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#535E58' }} tickFormatter={(v) => formatAxisINR(v)} />
                <YAxis type="category" dataKey="channel" tick={{ fontSize: 12, fill: '#1C2420', fontWeight: 600 }} width={130} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E4E0D8', fontSize: 12 }} formatter={(v) => formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Base Commodity" stackId="a" fill="#1B4332" />
                <Bar dataKey="Freight & Transit" stackId="a" fill="#5C6B57" />
                <Bar dataKey="Duty & Insurance" stackId="a" fill="#B45309" />
                <Bar dataKey="Port / Handling" stackId="a" fill="#D97706" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TerminalCard>
      </div>
    </div>
  );
}
