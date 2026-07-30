INTERNSHIP ID: CITS2908
NAME         : KALPANA MAMELLA
WEEKS        : 8
PROJECT NAME : UBER DATA ANALYTICS

# 🚕 Uber Analytics Console & Operations Dashboard

A real-time data analytics and telemetry dashboard built to visualize, filter, and analyze ride-sharing operations data. The platform features an interactive query system, AI fleet insights, and deep data distributions across hours, days, months, and passenger volumes.

🔗 **Live Demo:** [https://uber-data-analysis.vercel.app/](https://uber-data-analysis.vercel.app/)

---

## ⚡ Key Features

* **Operations Query Filtering:** Filter ride telemetry on the fly by passenger counts (Min/Max), pickup hours (00–23), and months (Jan–Dec).
* **Live KPI Telemetry Cards:** Real-time metrics tracking:
  * Total Trip Volume
  * Average Fare ($)
  * Total Revenue ($)
  * Average Passenger Group Size
  * Fare Outliers (Highest & Cleaned Lowest Fares)
* **AI Fleet Operations Insights:** Automated operational recommendations generated based on query adjustments.
* **10 Interactive Analytic Visualizations:**
  1. Hourly Trip Demand Volume
  2. Weekday Trip Demand Volume
  3. Monthly Trip Demand Volume
  4. Fare Distribution Histogram
  5. Average Fare by Passenger Count
  6. Revenue Timeline Trend
  7. Passenger Volume Distribution
  8. Revenue Profile per Month
  9. Revenue Profile per Hour
  10. Fleet Segment Performance (Weekday vs. Weekend)

---

## 🛠️ Tech Stack

* **Frontend:** Next.js (App Router), React, Tailwind CSS, Lucide Icons
* **Charts & Visualizations:** Recharts / Chart.js
* **Backend / API:** FastAPI (Uvicorn) / Next.js Server Routes
* **Deployment:** Vercel

---

## 📂 Project Structure

```text
├── src/
│   ├── app/
│   │   ├── dashboard/       # Main Analytics Console route
│   │   ├── page.js          # Landing page
│   │   └── layout.js        # Global layout & fonts
│   ├── components/
│   │   ├── Header.jsx       # Navigation & Flight Deck branding
│   │   ├── Filters.jsx      # Operations query filter panel
│   │   ├── KpiCards.jsx     # Telemetry metric cards
│   │   └── Charts/          # Interactive chart components
│   └── lib/
│       └── analytics.js     # Data processing logic & math filters
├── public/                  # Static assets & favicons
├── package.json
└── README.md
