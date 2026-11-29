"""
SoyPro AI - Time-Series Price Forecasting Service
Uses pandas, numpy, and scikit-learn (Ridge regression with seasonal Fourier harmonics
and trend regularization) to generate short-term and medium-term soybean price forecasts
with 80% and 95% confidence bands.
"""

import json
import sys
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline


def build_features(day_indices: np.ndarray) -> np.ndarray:
    """Build deterministic trend + multi-harmonic annual/semi-annual seasonal features."""
    t = day_indices.astype(float)
    annual = 2.0 * np.pi * t / 365.25
    semi = 2.0 * np.pi * t / 182.625
    quarter = 2.0 * np.pi * t / 91.3125
    return np.column_stack([
        t,
        np.sin(annual),
        np.cos(annual),
        np.sin(semi),
        np.cos(semi),
        np.sin(quarter),
        np.cos(quarter),
    ])


def forecast_series(dates: list[str], values: list[float], horizon_days: int, alpha: float = 12.0) -> dict:
    """Fit Ridge seasonal-trend model and produce point forecasts + confidence bands."""
    df = pd.DataFrame({
        "date": pd.to_datetime(dates),
        "value": pd.to_numeric(values, errors="coerce"),
    }).dropna().sort_values("date").reset_index(drop=True)

    if len(df) < 10:
        raise ValueError("At least 10 historical observations are required for forecasting.")

    t_hist = (df["date"] - df["date"].iloc[0]).dt.days.to_numpy()
    y_hist = df["value"].to_numpy()

    # Weight recent observations more heavily using exponentially decaying sample weights
    recency = np.exp((t_hist - t_hist[-1]) / 180.0)
    X_hist = build_features(t_hist)

    model = make_pipeline(StandardScaler(), Ridge(alpha=alpha))
    model.fit(X_hist, y_hist, ridge__sample_weight=recency)

    fitted = model.predict(X_hist)
    residuals = y_hist - fitted
    residual_std = float(np.std(residuals, ddof=1)) if len(residuals) > 2 else float(np.mean(y_hist) * 0.025)
    residual_std = max(residual_std, float(y_hist[-1]) * 0.012)

    # Anchor forecast smoothly to last observed value to eliminate step discontinuity
    anchor_offset = float(y_hist[-1] - fitted[-1])

    last_date = df["date"].iloc[-1]
    future_offsets = np.arange(1, horizon_days + 1)
    future_t = t_hist[-1] + future_offsets
    X_future = build_features(future_t)
    raw_pred = model.predict(X_future)

    # Exponentially decay the anchor adjustment over 21 days so long-run trend takes over
    decay = np.exp(-future_offsets / 21.0)
    point_pred = raw_pred + anchor_offset * decay

    # Uncertainty grows with sqrt(h)
    horizon_scale = np.sqrt(future_offsets / 7.0)
    sigma_h = residual_std * np.maximum(0.65, horizon_scale)

    forecast_points = []
    for i, offset in enumerate(future_offsets):
        f_date = (last_date + pd.Timedelta(days=int(offset))).strftime("%Y-%m-%d")
        val = float(round(point_pred[i], 2))
        s = float(sigma_h[i])
        forecast_points.append({
            "date": f_date,
            "predicted": val,
            "lower80": round(val - 1.2816 * s, 2),
            "upper80": round(val + 1.2816 * s, 2),
            "lower95": round(val - 1.96 * s, 2),
            "upper95": round(val + 1.96 * s, 2),
        })

    current_price = float(y_hist[-1])
    end_price = float(point_pred[-1])
    pct_change = ((end_price - current_price) / current_price) * 100.0 if current_price else 0.0

    if pct_change >= 1.5:
        direction = "BULLISH"
    elif pct_change <= -1.5:
        direction = "BEARISH"
    else:
        direction = "NEUTRAL"

    return {
        "currentPrice": round(current_price, 2),
        "horizonEndPrice": round(end_price, 2),
        "projectedChangePct": round(pct_change, 2),
        "direction": direction,
        "modelMetrics": {
            "algorithm": "Ridge Seasonal-Harmonic Regression",
            "residualStdDev": round(residual_std, 2),
            "observations": int(len(df)),
        },
        "points": forecast_points,
    }


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"error": "No JSON payload received on stdin."}))
        sys.exit(1)

    payload = json.loads(raw)
    history = payload.get("history", [])
    horizon_days = int(payload.get("horizonDays", 30))

    dates = [row["date"] for row in history]
    dom_vals = [row["domesticPrice"] for row in history]
    intl_vals = [row["internationalLandedPrice"] for row in history]

    domestic = forecast_series(dates, dom_vals, horizon_days)
    international = forecast_series(dates, intl_vals, horizon_days)

    result = {
        "status": "ok",
        "isSampleData": True,
        "horizonDays": horizon_days,
        "domestic": domestic,
        "international": international,
    }
    print(json.dumps(result))


if __name__ == "__main__":
    main()
