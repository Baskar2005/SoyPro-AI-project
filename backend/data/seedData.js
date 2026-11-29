/**
 * SoyPro AI - Demonstration Sample Data Generator
 * Clearly flagged as synthetic demonstration data (not actual ABT-CPD operational figures).
 */

export function generateHistoricalMarketData() {
  const series = [];
  const start = new Date('2025-12-01T00:00:00Z');
  const totalDays = 365; // 12 months up to late Nov 2026

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);

    // Seasonal harvest & crush cycle + realistic commodity noise
    const seasonal = Math.sin((2 * Math.PI * (i - 30)) / 365.25) * 26;
    const semiSeasonal = Math.cos((2 * Math.PI * i) / 182.6) * 9;
    const microWave = Math.sin(i * 0.27) * 4.5 + Math.cos(i * 0.13) * 3.5;
    const drift = (i / totalDays) * 18;

    const domesticPrice = Number((504 + seasonal + semiSeasonal + microWave + drift).toFixed(2));
    const intlFob = Number((432 + seasonal * 0.85 + semiSeasonal * 0.75 + microWave * 0.9 + drift * 0.9).toFixed(2));
    const freight = Number((34 + Math.sin(i * 0.08) * 3.2).toFixed(2));
    const dutyRate = 0.055; // 5.5% sample import duty
    const portHandling = 12.5;
    const inlandHaulage = 16.0;
    const internationalLandedPrice = Number(
      (intlFob + freight + intlFob * dutyRate + portHandling + inlandHaulage).toFixed(2)
    );

    series.push({
      date: iso,
      domesticPrice,
      internationalFobPrice: intlFob,
      oceanFreight: freight,
      importDutyPct: 5.5,
      portAndHaulage: Number((portHandling + inlandHaulage).toFixed(2)),
      internationalLandedPrice,
      isSampleData: true,
    });
  }
  return series;
}

export const INITIAL_INVENTORY_STATE = {
  isSampleData: true,
  currentStockMT: 1850,
  safetyStockMT: 950,
  reorderPointMT: 1450,
  maxCapacityMT: 5000,
  dailyConsumptionMT: 94,
  monthlyConsumptionMT: 2820,
  siloLocations: [
    { name: 'Silo A — Primary Crush Plant', capacityMT: 2200, stockMT: 980, moisturePct: 11.4, grade: 'FAQ Grade I' },
    { name: 'Silo B — Port Receiving Terminal', capacityMT: 1800, stockMT: 590, moisturePct: 11.8, grade: 'Non-GMO Import' },
    { name: 'Silo C — Buffer Reserve', capacityMT: 1000, stockMT: 280, moisturePct: 11.2, grade: 'Domestic Spot' },
  ],
  suppliers: [
    { id: 'SUP-01', name: 'Heartland Agri-Commodities (Sample)', origin: 'Domestic', leadTimeDays: 5, reliabilityPct: 96.4, minLotMT: 250, activeContractPriceUSD: 528.5 },
    { id: 'SUP-02', name: 'Midwest Grain Cooperative (Sample)', origin: 'Domestic', leadTimeDays: 7, reliabilityPct: 94.1, minLotMT: 300, activeContractPriceUSD: 524.0 },
    { id: 'SUP-03', name: 'Paranagua Bulk Exports (Sample)', origin: 'International', leadTimeDays: 22, reliabilityPct: 91.8, minLotMT: 1000, activeContractPriceUSD: 448.0 },
    { id: 'SUP-04', name: 'Santos Maritime Grain (Sample)', origin: 'International', leadTimeDays: 26, reliabilityPct: 89.5, minLotMT: 1200, activeContractPriceUSD: 444.5 },
  ],
};

export const INITIAL_PROCUREMENT_RECORDS = [
  { id: 'PO-2026-1048', date: '2026-11-24', supplier: 'Heartland Agri-Commodities (Sample)', source: 'Domestic', quantityMT: 650, unitPriceUSD: 526.4, landedCostUSD: 342160, leadTimeDays: 5, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1047', date: '2026-11-18', supplier: 'Paranagua Bulk Exports (Sample)', source: 'International', quantityMT: 1500, unitPriceUSD: 511.8, landedCostUSD: 767700, leadTimeDays: 22, status: 'In Transit', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1046', date: '2026-11-11', supplier: 'Midwest Grain Cooperative (Sample)', source: 'Domestic', quantityMT: 800, unitPriceUSD: 521.0, landedCostUSD: 416800, leadTimeDays: 6, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1045', date: '2026-11-02', supplier: 'Santos Maritime Grain (Sample)', source: 'International', quantityMT: 1200, unitPriceUSD: 505.2, landedCostUSD: 606240, leadTimeDays: 25, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1044', date: '2026-10-25', supplier: 'Heartland Agri-Commodities (Sample)', source: 'Domestic', quantityMT: 550, unitPriceUSD: 518.5, landedCostUSD: 285175, leadTimeDays: 5, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1043', date: '2026-10-14', supplier: 'Paranagua Bulk Exports (Sample)', source: 'International', quantityMT: 1800, unitPriceUSD: 498.6, landedCostUSD: 897480, leadTimeDays: 21, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
  { id: 'PO-2026-1042', date: '2026-10-03', supplier: 'Midwest Grain Cooperative (Sample)', source: 'Domestic', quantityMT: 700, unitPriceUSD: 514.0, landedCostUSD: 359800, leadTimeDays: 7, status: 'Delivered', grade: 'FAQ Grade I', isSampleData: true },
  { id: 'PO-2026-1041', date: '2026-09-22', supplier: 'Santos Maritime Grain (Sample)', source: 'International', quantityMT: 1400, unitPriceUSD: 493.4, landedCostUSD: 690760, leadTimeDays: 24, status: 'Delivered', grade: 'Non-GMO Import', isSampleData: true },
];
