import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Cpu,
  Globe2,
  Layers,
  ShieldCheck,
  TrendingUp,
  ChevronRight,
} from 'lucide-react';
import { formatINR } from './ui/TerminalUI';

export default function LandingPage({ onEnterDashboard, latestMarket, inventory, optimization }) {
  const domPrice = latestMarket?.domesticPrice ?? 528.4;
  const intlPrice = latestMarket?.internationalLandedPrice ?? 512.1;
  const rawSpread = domPrice - intlPrice;
  const spreadFormatted = formatINR(Math.abs(rawSpread));
  const spreadLabel = rawSpread >= 0 ? `+${spreadFormatted}/MT Import Advantage` : `+${spreadFormatted}/MT Domestic Advantage`;
  const coverDays = inventory ? Math.round(inventory.currentStockMT / inventory.dailyConsumptionMT) : 19;

  const scrollToApproach = () => {
    const el = document.getElementById('our-approach');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#1C2420]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4E0D8] bg-[#F8F6F1]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#1B4332] font-mono-tabular text-xs font-bold tracking-wider text-[#F8F6F1]">
              SP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-wider text-[#1C2420]">SOYPRO AI</span>
                <span className="rounded border border-[#E4E0D8] bg-white px-1.5 py-0.5 font-mono-tabular text-[10px] font-medium text-[#5C6B57]">
                  TERMINAL v2.4
                </span>
              </div>
              <p className="text-[11px] text-[#535E58]">Turning Market Uncertainty into Procurement Intelligence.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded bg-[#B45309]/10 px-2 py-1 font-mono-tabular text-[11px] font-medium text-[#B45309] sm:inline-block">
              DEMO · SAMPLE DATA ONLY
            </span>
            <a
              href="./judge-validation/"
              className="hidden rounded-md border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#535E58] transition-colors hover:bg-[#F2EFE8] hover:text-[#1C2420] sm:inline-flex"
            >
              Judge Validation
            </a>
            <button
              onClick={onEnterDashboard}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#F8F6F1] transition-colors hover:bg-[#143326]"
            >
              Open Terminal
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-14 lg:pt-20">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E0D8] bg-white px-3 py-1 text-xs font-medium text-[#5C6B57]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1B4332]" />
              ABT-CPD Procurement Decision Support System
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#1C2420] sm:text-5xl lg:leading-[1.1]">
              Smarter Procurement.
              <span className="block text-[#1B4332]">Stronger Decisions.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#535E58]">
              An intelligent platform that forecasts soybean prices, compares sourcing costs and optimizes procurement decisions. Built for procurement managers, supply chain analysts, and executive leadership navigating volatile commodity markets.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={onEnterDashboard}
                className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-5 py-3 text-sm font-semibold text-[#F8F6F1] shadow-sm transition-colors hover:bg-[#143326]"
              >
                Explore Intelligence Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={scrollToApproach}
                className="inline-flex items-center gap-2 rounded-md border border-[#D4CFC4] bg-white px-5 py-3 text-sm font-semibold text-[#1C2420] transition-colors hover:bg-[#F2EFE8]"
              >
                Discover Our Approach
                <ChevronRight className="h-4 w-4 text-[#5C6B57]" />
              </button>
            </div>

            <p className="mt-6 text-xs text-[#535E58]">
              * All telemetry displayed in this workspace uses realistic demonstration sample data and never represents actual ABT-CPD operational records.
            </p>
          </div>

          {/* Minimalist Terminal Snapshot Widget */}
          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#E4E0D8] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E4E0D8] bg-[#F2EFE8]/60 px-4 py-2.5">
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#535E58]">
                  LIVE TERMINAL SNAPSHOT · SAMPLE
                </span>
                <span className="rounded bg-[#1B4332]/10 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#1B4332]">
                  SOLVER READY
                </span>
              </div>

              <div className="divide-y divide-[#E4E0D8]">
                <div className="grid grid-cols-2 divide-x divide-[#E4E0D8]">
                  <div className="p-4">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#535E58]">Domestic Spot (INR)</div>
                    <div className="mt-1 font-mono-tabular text-xl font-semibold text-[#1C2420]">
                      {formatINR(domPrice)}<span className="text-xs font-normal text-[#535E58]">/MT</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#535E58]">Intl Landed (INR)</div>
                    <div className="mt-1 font-mono-tabular text-xl font-semibold text-[#1B4332]">
                      {formatINR(intlPrice)}<span className="text-xs font-normal text-[#535E58]">/MT</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3 text-xs">
                  <span className="text-[#535E58]">Domestic vs. Import Spread</span>
                  <span className="font-mono-tabular font-semibold text-[#B45309]">
                    {spreadLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between px-4 py-3 text-xs">
                  <span className="text-[#535E58]">Current Silo Stock Cover</span>
                  <span className="font-mono-tabular font-semibold text-[#1C2420]">
                    {inventory?.currentStockMT?.toLocaleString() ?? '1,850'} MT ({coverDays} days)
                  </span>
                </div>

                <div className="bg-[#1B4332]/[0.04] p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
                    Decision Intelligence Output
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#1C2420]">
                    Recommended action: Execute{' '}
                    <span className="font-mono-tabular font-semibold">
                      {optimization?.summary?.recommendedImmediatePurchaseMT?.toLocaleString() ?? '2,800'} MT
                    </span>{' '}
                    across <span className="font-semibold">{optimization?.summary?.recommendedChannel ?? 'Blended Import/Domestic'}</span> to protect safety stock ahead of projected price uptick.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Description & Challenge */}
      <section className="border-y border-[#E4E0D8] bg-white py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[#B45309]">
                01 / THE PROCUREMENT CHALLENGE
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1C2420]">
                Navigating Price Volatility & Cross-Market Complexity
              </h2>
            </div>
            <div className="lg:col-span-7">
              <p className="text-sm leading-relaxed text-[#535E58]">
                Soybean price volatility, seasonal availability and differences between domestic and international markets make procurement decisions challenging. Businesses must balance purchase prices, inventory, consumption, lead times and landed costs while maintaining uninterrupted raw-material availability.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: TrendingUp,
                    title: 'Market Volatility',
                    desc: 'Harvest cycles, export tariffs, and weather shifts create sudden spot-price swings.',
                  },
                  {
                    icon: Globe2,
                    title: 'Landed Cost Spreads',
                    desc: 'FOB discounts can vanish once ocean freight, customs duty, and port haulage are tallied.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Buffer & Lead Times',
                    desc: '22+ day maritime transit times clash with tight daily plant crush schedules.',
                  },
                ].map((item) => (
                  <div key={item.title} className="rounded-md border border-[#E4E0D8] bg-[#FAF9F5] p-4">
                    <item.icon className="h-4 w-4 text-[#1B4332]" />
                    <h3 className="mt-2.5 text-xs font-semibold text-[#1C2420]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#535E58]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Approach */}
      <section id="our-approach" className="py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[#1B4332]">
              02 / OUR APPROACH
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1C2420]">
              From Historical Signals to Explainable Execution
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#535E58]">
              Transform historical market and procurement data into actionable intelligence through price forecasting, sourcing comparison and procurement optimization.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                step: 'STAGE 01',
                icon: BarChart3,
                title: 'AI Price Forecasting',
                body: 'Seasonal-harmonic regression decomposes historical domestic and international quotes into 30-to-90-day forward curves with 80% and 95% confidence bands.',
              },
              {
                step: 'STAGE 02',
                icon: Layers,
                title: 'Total Landed-Cost Engine',
                body: 'Normalizes ex-mandi domestic rates against FOB international quotes plus ocean freight, import duty, port handling, and inland haulage.',
              },
              {
                step: 'STAGE 03',
                icon: Cpu,
                title: 'LP Procurement Optimization',
                body: 'Linear programming evaluates lead times, silo capacity, consumption burn rates, and safety stock to prescribe exact purchase timing and channel mix.',
              },
            ].map((card) => (
              <div key={card.step} className="rounded-lg border border-[#E4E0D8] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#5C6B57]">{card.step}</span>
                  <card.icon className="h-4 w-4 text-[#1B4332]" />
                </div>
                <h3 className="mt-3 text-base font-semibold text-[#1C2420]">{card.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#535E58]">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Philosophy Footer */}
      <footer className="border-t border-[#E4E0D8] bg-[#1C2420] py-12 text-[#F8F6F1]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div>
            <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#A3B18A]">SOYPRO AI PHILOSOPHY</p>
            <p className="mt-2 text-lg font-semibold tracking-tight">
              "Don't just predict the market. Make the right procurement decision."
            </p>
          </div>
          <button
            onClick={onEnterDashboard}
            className="inline-flex items-center gap-2 rounded-md bg-[#F8F6F1] px-5 py-2.5 text-xs font-semibold text-[#1C2420] transition-colors hover:bg-[#E4E0D8]"
          >
            Launch Procurement Terminal
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
