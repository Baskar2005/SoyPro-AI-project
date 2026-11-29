import React from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatINR, formatINRCompact, formatAxisINR } from '../../utils/currency';

export { formatINR, formatINRCompact, formatAxisINR };

export function SampleDataBanner({ storeMode, connectedToApi }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E4E0D8] bg-[#F2EFE8] px-3.5 py-2 text-xs text-[#535E58]">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded bg-[#B45309]/10 px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#B45309]">
          <AlertTriangle className="h-3 w-3" />
          SAMPLE DATA
        </span>
        <span>
          Demonstration environment — simulated INR (₹) prices, forecasts, and procurement plans are illustrative only and do not represent actual ABT-CPD operational records.
        </span>
      </div>
      <span className="font-mono-tabular text-[11px] text-[#5C6B57]">
        Currency: INR (en-IN) · Engine: {connectedToApi ? `Express + Python ML/LP (${storeMode})` : 'Local Analytical Mode'}
      </span>
    </div>
  );
}

export function TerminalCard({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-[#E4E0D8] bg-white shadow-[0_1px_2px_rgba(28,36,32,0.03)] ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E0D8] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-[#1C2420]">{title}</h3>
            {subtitle && <p className="text-xs text-[#535E58]">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function KpiCard({ label, value, subtext, delta, deltaLabel, statusTone = 'neutral', icon: Icon }) {
  const toneMap = {
    positive: 'text-[#1B4332] bg-[#1B4332]/10',
    warning: 'text-[#B45309] bg-[#B45309]/10',
    critical: 'text-[#991B1B] bg-[#991B1B]/10',
    neutral: 'text-[#5C6B57] bg-[#5C6B57]/10',
  };

  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;

  return (
    <div className="rounded-lg border border-[#E4E0D8] bg-white p-4 shadow-[0_1px_2px_rgba(28,36,32,0.03)] transition-colors hover:border-[#CBC5B8]">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-[#5C6B57]" />}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono-tabular text-2xl font-semibold tracking-tight text-[#1C2420]">{value}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#535E58]">{subtext}</span>
        {delta !== undefined && (
          <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-tabular text-[11px] font-medium ${toneMap[statusTone]}`}>
            <DeltaIcon className="h-3 w-3" />
            {delta > 0 ? '+' : ''}{delta}% {deltaLabel || ''}
          </span>
        )}
      </div>
    </div>
  );
}

export function StatusPill({ status }) {
  const map = {
    Delivered: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20',
    Optimal: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20',
    Healthy: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20',
    'In Transit': 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20',
    Scheduled: 'bg-[#5C6B57]/12 text-[#3F4D3B] border-[#5C6B57]/25',
    Watch: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20',
    Critical: 'bg-[#991B1B]/10 text-[#991B1B] border-[#991B1B]/20',
    BULLISH: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20',
    BEARISH: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20',
    NEUTRAL: 'bg-[#5C6B57]/10 text-[#5C6B57] border-[#5C6B57]/20',
  };
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 font-mono-tabular text-[11px] font-medium ${map[status] || 'bg-[#F2EFE8] text-[#535E58] border-[#E4E0D8]'}`}>
      {status}
    </span>
  );
}
