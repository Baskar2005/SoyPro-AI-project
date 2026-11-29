# SoyPro AI — Commodity Intelligence Terminal

> **Philosophy:** *"Don't just predict the market. Make the right procurement decision."*

SoyPro AI is an AI-powered Soybean Procurement Decision Support System designed for ABT-CPD Procurement Managers, Supply Chain Analysts, and Management, formatted in **Indian Rupees (INR – ₹)** using the `en-IN` numbering system.

**Disclaimer:** All prices, inventory numbers, forecasts, and procurement plans in this workspace use synthetic demonstration sample data and do not represent actual ABT-CPD operational figures.

## Architecture

- **`frontend/`**: React.js, Tailwind CSS v4, Recharts, Lucide Icons — Commodity Intelligence Terminal UI with Landing Page + 9-module collapsible dashboard. Includes a deterministic client-side analytical fallback so the app runs standalone on **GitHub Pages** as well.
- **`backend/`**: Node.js, Express.js, Mongoose (MongoDB schemas with automatic in-memory sample store fallback when MongoDB is not configured) + INR/FX conversion endpoints.
- **`services/ml_forecasting/`**: Python (`pandas`, `numpy`, `scikit-learn`) Ridge seasonal-harmonic time-series forecasting service with 80% and 95% confidence bands.
- **`services/optimization/`**: Python (`scipy.optimize.linprog` HiGHS / OR-Tools compatible) multi-period Linear Programming procurement optimizer.

## Quick Start (Local Full Stack)

1. **Backend API** (connects to Python ML/LP services):
   ```bash
   cd backend
   npm install
   npm start
   ```
   *(Optional)* Set `MONGODB_URI=mongodb://127.0.0.1:27017/soypro_ai` to persist to MongoDB.

2. **Frontend Terminal**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Publish & Run on GitHub Pages

1. Create a new empty repository on GitHub (e.g., `soypro-ai`).
2. Push this repository:
   ```bash
   git remote add origin https://github.com/<YOUR_USERNAME>/soypro-ai.git
   git branch -M main
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. The workflow in `.github/workflows/deploy-pages.yml` will automatically verify the Python LP optimizer, build the React frontend, and publish it live at `https://<YOUR_USERNAME>.github.io/soypro-ai/`.
