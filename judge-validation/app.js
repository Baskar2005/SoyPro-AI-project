(function () {
  const FX_USD_TO_INR = 84.5;
  const DOM_LOGISTICS_INR = 18.5; // Trucking + grading
  const INTL_FREIGHT_INR = 34.0;
  const INTL_PORT_INLAND_INR = 28.5;
  const SAFETY_STOCK_MT = 950;

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(val || 0));

  const formatINRCompact = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  // Mobile navigation toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
    navLinks.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => navLinks.classList.remove('open'))
    );
  }

  // Prototype DOM elements
  const inDomSpot = document.getElementById('inDomSpot');
  const inIntlCurr = document.getElementById('inIntlCurr');
  const inIntlFob = document.getElementById('inIntlFob');
  const inDuty = document.getElementById('inDuty');
  const inShock = document.getElementById('inShock');
  const inStock = document.getElementById('inStock');
  const inBurn = document.getElementById('inBurn');

  if (!inDomSpot) return;

  // Handle currency switch on International FOB input
  inIntlCurr.addEventListener('change', () => {
    const currVal = Number(inIntlFob.value || 0);
    if (inIntlCurr.value === 'USD') {
      inIntlFob.value = (currVal / FX_USD_TO_INR).toFixed(2);
    } else {
      inIntlFob.value = (currVal * FX_USD_TO_INR).toFixed(2);
    }
    recalculate();
  });

  function renderForecastSvg(domNow, intlNow, shockPct) {
    const svg = document.getElementById('forecastSvg');
    const histCount = 24;
    const fcstCount = 15;
    const domHist = [];
    const intlHist = [];

    for (let i = histCount - 1; i >= 0; i--) {
      const wave = Math.sin(i * 0.45) * 6.5;
      domHist.push(domNow - i * 0.35 + wave);
      intlHist.push(intlNow - i * 0.25 + wave * 0.8);
    }

    const domFcst = [domHist[domHist.length - 1]];
    const intlFcst = [intlHist[intlHist.length - 1]];
    for (let d = 1; d <= fcstCount; d++) {
      const shockStep = (shockPct / 100) * (d / fcstCount);
      domFcst.push(domNow * (1 + shockStep + d * 0.0012));
      intlFcst.push(intlNow * (1 + shockStep * 0.9 + d * 0.001));
    }

    const allVals = [...domHist, ...intlHist, ...domFcst, ...intlFcst];
    const minY = Math.min(...allVals) - 12;
    const maxY = Math.max(...allVals) + 12;
    const W = 680;
    const H = 210;
    const padL = 56;
    const padR = 16;
    const padT = 16;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const totalPts = histCount + fcstCount;

    const xAt = (idx) => padL + (idx / (totalPts - 1)) * plotW;
    const yAt = (val) => padT + ((maxY - val) / Math.max(1, maxY - minY)) * plotH;

    const toPath = (arr, startIdx) =>
      arr
        .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(startIdx + i).toFixed(1)} ${yAt(v).toFixed(1)}`)
        .join(' ');

    const splitX = xAt(histCount - 1).toFixed(1);
    const gridLines = [0, 0.5, 1]
      .map((t) => {
        const y = (padT + t * plotH).toFixed(1);
        const label = formatINRCompact(maxY - t * (maxY - minY));
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E4E0D8" stroke-dasharray="3 3" />
                <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#535E58" font-family="IBM Plex Mono, monospace">${label}</text>`;
      })
      .join('');

    svg.innerHTML = `
      ${gridLines}
      <line x1="${splitX}" y1="${padT}" x2="${splitX}" y2="${H - padB}" stroke="#535E58" stroke-dasharray="4 3" />
      <text x="${Number(splitX) + 5}" y="${padT + 11}" font-size="10" fill="#535E58" font-family="IBM Plex Mono, monospace">Forecast Start</text>
      <path d="${toPath(domHist, 0)}" fill="none" stroke="#1B4332" stroke-width="2.2" />
      <path d="${toPath(intlHist, 0)}" fill="none" stroke="#B45309" stroke-width="2.2" />
      <path d="${toPath(domFcst, histCount - 1)}" fill="none" stroke="#1B4332" stroke-width="2.2" stroke-dasharray="5 4" />
      <path d="${toPath(intlFcst, histCount - 1)}" fill="none" stroke="#B45309" stroke-width="2.2" stroke-dasharray="5 4" />
      <text x="${padL}" y="${H - 6}" font-size="10" fill="#535E58">Historical (24D)</text>
      <text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="10" fill="#535E58">
        <tspan fill="#1B4332">■ Domestic</tspan>  <tspan fill="#B45309">■ Intl Landed</tspan>
      </text>
    `;
  }

  function renderCompareSvg(domLanded, intlLanded) {
    const svg = document.getElementById('compareSvg');
    const maxVal = Math.max(domLanded, intlLanded, 100) * 1.15;
    const barMaxW = 410;
    const domW = ((domLanded / maxVal) * barMaxW).toFixed(1);
    const intlW = ((intlLanded / maxVal) * barMaxW).toFixed(1);

    svg.innerHTML = `
      <text x="8" y="34" font-size="12" font-weight="600" fill="#1C2420">Domestic Landed</text>
      <rect x="140" y="18" width="${domW}" height="24" rx="4" fill="#1B4332" />
      <text x="${148 + Number(domW)}" y="34" font-size="12" font-weight="600" fill="#1C2420" font-family="IBM Plex Mono, monospace">${formatINR(domLanded)}/MT</text>

      <text x="8" y="80" font-size="12" font-weight="600" fill="#1C2420">Intl Landed</text>
      <rect x="140" y="64" width="${intlW}" height="24" rx="4" fill="#B45309" />
      <text x="${148 + Number(intlW)}" y="80" font-size="12" font-weight="600" fill="#1C2420" font-family="IBM Plex Mono, monospace">${formatINR(intlLanded)}/MT</text>
    `;
  }

  function recalculate() {
    const domSpot = Math.max(1, Number(inDomSpot.value || 510.7));
    const rawFob = Math.max(0.1, Number(inIntlFob.value || 448));
    const dutyPct = Number(inDuty.value || 5.5);
    const shockPct = Number(inShock.value || 0);
    const stockMT = Number(inStock.value || 1850);
    const burnMT = Number(inBurn.value || 94);

    const fobInr = inIntlCurr.value === 'USD' ? rawFob * FX_USD_TO_INR : rawFob;
    const shockedDomSpot = domSpot * (1 + shockPct / 100);
    const shockedFobInr = fobInr * (1 + shockPct / 100);

    const domLanded = shockedDomSpot + DOM_LOGISTICS_INR;
    const cif = shockedFobInr + INTL_FREIGHT_INR + shockedFobInr * 0.0045;
    const duty = cif * (dutyPct / 100);
    const intlLanded = cif + duty + INTL_PORT_INLAND_INR;

    const coverDays = Math.round(stockMT / Math.max(1, burnMT));
    const stockValuation = stockMT * shockedDomSpot;

    // 25-day replenishment target minus current stock
    const targetStock = burnMT * 25 + SAFETY_STOCK_MT;
    const recQty = Math.max(250, Math.round((targetStock - stockMT) / 10) * 10);
    const preferable = intlLanded < domLanded && coverDays >= 22 ? 'International Import' : 'Domestic Spot / Contract';
    const unitRate = preferable.startsWith('International') ? intlLanded : domLanded;
    const totalLotCost = recQty * unitRate;

    document.getElementById('valDomSpot').textContent = formatINR(domSpot);
    document.getElementById('valDuty').textContent = `${dutyPct.toFixed(1)}%`;
    document.getElementById('valShock').textContent = `${shockPct > 0 ? '+' : ''}${shockPct}%`;
    document.getElementById('valStock').textContent = `${stockMT.toLocaleString('en-IN')} MT`;
    document.getElementById('valBurn').textContent = `${burnMT} MT/d`;

    document.getElementById('outDomLanded').textContent = formatINR(domLanded);
    document.getElementById('outIntlLanded').textContent = formatINR(intlLanded);
    document.getElementById('outIntlSub').textContent =
      inIntlCurr.value === 'USD' ? `USD→INR @ ₹${FX_USD_TO_INR} + Duty ${dutyPct}%` : `FOB + Frt + Duty ${dutyPct}% + Port`;
    document.getElementById('outCover').textContent = `${coverDays} days`;
    document.getElementById('outStockVal').textContent = `Val: ${formatINRCompact(stockValuation)}`;
    document.getElementById('outRecQty').textContent = `${recQty.toLocaleString('en-IN')} MT`;
    document.getElementById('outRecChannel').textContent = preferable;

    const spread = Math.abs(domLanded - intlLanded);
    document.getElementById('outRecommendation').innerHTML = `
      <strong style="color:var(--accent-forest)">Explainable Decision Output (Synthetic Demo):</strong>
      With <strong>${coverDays} days</strong> of stock cover and a <strong>${formatINR(spread)}/MT</strong> landed spread,
      purchase <strong>${recQty.toLocaleString('en-IN')} MT</strong> via <strong>${preferable}</strong>
      at an estimated total landed cost of <strong class="mono">${formatINRCompact(totalLotCost)}</strong>
      (${coverDays < 22 ? 'domestic lead time of 5 days protects the 950 MT safety floor ahead of 22-day import transit' : 'silo buffer supports 22-day maritime import window'}).
    `;

    renderForecastSvg(domLanded, intlLanded, shockPct);
    renderCompareSvg(domLanded, intlLanded);
  }

  [inDomSpot, inIntlFob, inDuty, inShock, inStock, inBurn].forEach((el) =>
    el.addEventListener('input', recalculate)
  );

  recalculate();
})();
