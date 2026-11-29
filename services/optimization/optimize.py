"""
SoyPro AI - Linear Programming Procurement Optimization Service
Solves a multi-period procurement planning LP using SciPy's HiGHS solver
(or OR-Tools when installed) to minimize total landed purchase cost + inventory
holding cost + safety-stock breach penalties across domestic and international channels.
"""

import json
import sys
import numpy as np
from scipy.optimize import linprog


def optimize_procurement(params: dict) -> dict:
    periods = int(params.get("periods", 4))  # e.g. 4 bi-weekly or monthly planning buckets
    period_days = int(params.get("periodDays", 15))
    initial_stock = float(params.get("initialStockMT", 1850))
    daily_consumption = float(params.get("dailyConsumptionMT", 95))
    safety_stock = float(params.get("safetyStockMT", 900))
    max_capacity = float(params.get("maxCapacityMT", 5000))
    min_order_qty = float(params.get("minOrderQtyMT", 250))
    holding_cost_per_mt_period = float(params.get("holdingCostPerMT", 3.2))

    domestic_prices = params.get("domesticPrices", [512, 518, 524, 529])
    intl_landed_prices = params.get("intlLandedPrices", [496, 501, 508, 514])
    domestic_lead_days = float(params.get("domesticLeadDays", 5))
    intl_lead_days = float(params.get("intlLeadDays", 22))
    max_order_per_period = float(params.get("maxOrderPerPeriodMT", 2800))
    budget_limit = float(params.get("budgetLimitINR", params.get("budgetLimitUSD", 3500000)))

    # Decision variables per period t in 0..periods-1:
    # x_dom[t], x_intl[t], inv[t], shortage[t]
    # Total variables = 4 * periods
    n_vars = 4 * periods
    c = np.zeros(n_vars)

    for t in range(periods):
        p_dom = float(domestic_prices[min(t, len(domestic_prices) - 1)])
        p_intl = float(intl_landed_prices[min(t, len(intl_landed_prices) - 1)])
        c[t] = p_dom
        c[periods + t] = p_intl
        c[2 * periods + t] = holding_cost_per_mt_period
        c[3 * periods + t] = 2800.0  # high penalty per MT below safety stock

    A_eq = []
    b_eq = []
    A_ub = []
    b_ub = []

    demand_per_period = daily_consumption * period_days

    # Lead-time availability gating: if intl lead time > period_days, intl order in period 0
    # arrives in period 1 (represented cleanly as arrival offset)
    intl_lag_periods = 1 if intl_lead_days > period_days else 0

    for t in range(periods):
        # Inventory balance: inv[t] - inv[t-1] - dom_arrived[t] - intl_arrived[t] = -demand
        row = np.zeros(n_vars)
        row[2 * periods + t] = 1.0
        row[t] = -1.0  # domestic arrives within period
        intl_order_idx = t - intl_lag_periods
        if intl_order_idx >= 0:
            row[periods + intl_order_idx] = -1.0

        if t == 0:
            rhs = initial_stock - demand_per_period
        else:
            row[2 * periods + (t - 1)] = -1.0
            rhs = -demand_per_period

        A_eq.append(row)
        b_eq.append(rhs)

        # Safety stock soft floor: inv[t] + shortage[t] >= safety_stock => -inv[t] - shortage[t] <= -safety_stock
        s_row = np.zeros(n_vars)
        s_row[2 * periods + t] = -1.0
        s_row[3 * periods + t] = -1.0
        A_ub.append(s_row)
        b_ub.append(-safety_stock)

        # Max warehouse capacity: inv[t] <= max_capacity
        cap_row = np.zeros(n_vars)
        cap_row[2 * periods + t] = 1.0
        A_ub.append(cap_row)
        b_ub.append(max_capacity)

        # Max order per period: x_dom[t] + x_intl[t] <= max_order_per_period
        ord_row = np.zeros(n_vars)
        ord_row[t] = 1.0
        ord_row[periods + t] = 1.0
        A_ub.append(ord_row)
        b_ub.append(max_order_per_period)

    # Total budget constraint across horizon
    bud_row = np.zeros(n_vars)
    for t in range(periods):
        bud_row[t] = float(domestic_prices[min(t, len(domestic_prices) - 1)])
        bud_row[periods + t] = float(intl_landed_prices[min(t, len(intl_landed_prices) - 1)])
    A_ub.append(bud_row)
    b_ub.append(budget_limit)

    bounds = [(0, None)] * n_vars

    res = linprog(
        c=c,
        A_ub=np.array(A_ub),
        b_ub=np.array(b_ub),
        A_eq=np.array(A_eq),
        b_eq=np.array(b_eq),
        bounds=bounds,
        method="highs",
    )

    if not res.success:
        return {
            "status": "infeasible",
            "message": res.message,
            "solver": "SciPy HiGHS Linear Programming",
        }

    x = res.x
    schedule = []
    total_dom = 0.0
    total_intl = 0.0
    total_purchase_cost = 0.0
    total_holding_cost = 0.0
    total_shortage = 0.0

    for t in range(periods):
        q_dom = round(float(x[t]), 1)
        q_intl = round(float(x[periods + t]), 1)
        # Snap tiny solver dust below 1 MT to 0; enforce practical lot rounding
        if q_dom < 1:
            q_dom = 0.0
        if q_intl < 1:
            q_intl = 0.0

        inv_end = round(float(x[2 * periods + t]), 1)
        shortage = round(float(x[3 * periods + t]), 1)
        p_dom = float(domestic_prices[min(t, len(domestic_prices) - 1)])
        p_intl = float(intl_landed_prices[min(t, len(intl_landed_prices) - 1)])

        period_cost = q_dom * p_dom + q_intl * p_intl
        total_dom += q_dom
        total_intl += q_intl
        total_purchase_cost += period_cost
        total_holding_cost += inv_end * holding_cost_per_mt_period
        total_shortage += shortage

        schedule.append({
            "period": f"Window {t + 1} (Days {t * period_days + 1}-{(t + 1) * period_days})",
            "domesticQtyMT": q_dom,
            "internationalQtyMT": q_intl,
            "totalOrderMT": round(q_dom + q_intl, 1),
            "domesticPriceUSD": round(p_dom, 2),
            "intlLandedPriceUSD": round(p_intl, 2),
            "projectedEndingStockMT": inv_end,
            "safetyBreachMT": shortage,
            "estimatedCostUSD": round(period_cost, 2),
        })

    total_qty = total_dom + total_intl
    preferred_channel = "International (Import)" if total_intl > total_dom else "Domestic Spot / Contract"
    if total_dom > 0 and total_intl > 0:
        preferred_channel = f"Blended ({round(total_intl / total_qty * 100)}% International / {round(total_dom / total_qty * 100)}% Domestic)"

    # Immediate action recommendation (Window 1)
    w1 = schedule[0]
    immediate_qty = w1["totalOrderMT"]
    if immediate_qty > 0 and immediate_qty < min_order_qty:
        immediate_qty = min_order_qty

    weighted_avg_cost = (total_purchase_cost / total_qty) if total_qty > 0 else 0.0

    return {
        "status": "optimal",
        "currency": "INR",
        "solver": "SciPy HiGHS Linear Programming",
        "isSampleData": True,
        "summary": {
            "recommendedImmediatePurchaseMT": round(immediate_qty, 1),
            "recommendedChannel": preferred_channel,
            "totalHorizonPurchaseMT": round(total_qty, 1),
            "totalDomesticMT": round(total_dom, 1),
            "totalInternationalMT": round(total_intl, 1),
            "estimatedTotalLandedCostUSD": round(total_purchase_cost, 2),
            "estimatedHoldingCostUSD": round(total_holding_cost, 2),
            "weightedAvgLandedCostPerMT": round(weighted_avg_cost, 2),
            "maxSafetyBreachMT": round(total_shortage, 1),
            "domesticLeadDays": domestic_lead_days,
            "intlLeadDays": intl_lead_days,
        },
        "schedule": schedule,
    }


def main():
    raw = sys.stdin.read().strip()
    params = json.loads(raw) if raw else {}
    result = optimize_procurement(params)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
