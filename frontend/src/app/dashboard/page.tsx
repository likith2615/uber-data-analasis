"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";
import { 
  Download, FileSpreadsheet, Sparkles, Filter, Calendar, Users, 
  DollarSign, Clock, ListFilter, AlertTriangle, RefreshCw, Sun, Moon, ArrowLeft
} from "lucide-react";
import Link from "next/link";

// Dynamic map import to disable SSR (window object required by Leaflet)
const MapConsole = dynamic(() => import("@/components/MapConsole"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-card/30 rounded-xl border border-border flex items-center justify-center animate-pulse">
      <span className="text-muted-foreground text-sm font-mono">Loading Telematics Viewport...</span>
    </div>
  ),
});

// Custom animated counter for premium numeric roll
function AnimatedCounter({ value, prefix = "", suffix = "", decimals = 0 }: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / 800, 1);
      const easeOutQuad = progress * (2 - progress);
      setDisplayValue(easeOutQuad * value);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };
    window.requestAnimationFrame(step);
  }, [value]);

  const formatted = displayValue.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return <span>{prefix}{formatted}{suffix}</span>;
}

export default function Dashboard() {
  // Theme state
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Filters State
  const [startDate, setStartDate] = useState("2009-01-01");
  const [endDate, setEndDate] = useState("2015-06-30");
  const [minPassenger, setMinPassenger] = useState(1);
  const [maxPassenger, setMaxPassenger] = useState(6);
  const [minFare, setMinFare] = useState(0);
  const [maxFare, setMaxFare] = useState(150);
  const [selectedHour, setSelectedHour] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");

  // UI Control states
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Aggregated data states
  const [kpis, setKpis] = useState({
    total_trips: 0,
    avg_fare: 0,
    total_revenue: 0,
    avg_passengers: 0,
    highest_fare: 0,
    lowest_fare: 0
  });

  const [charts, setCharts] = useState<any>({
    hourly_trips: [],
    daily_trips: [],
    monthly_trips: [],
    fare_distribution: [],
    fare_by_passenger: [],
    revenue_trend: [],
    passenger_distribution: [],
    monthly_revenue: [],
    hourly_revenue: [],
    weekend_vs_weekday: []
  });

  const [mapPoints, setMapPoints] = useState<any[]>([]);
  const [insights, setInsights] = useState<string[]>([]);

  // Build API Query Parameters
  const getQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    params.append("min_passenger", String(minPassenger));
    params.append("max_passenger", String(maxPassenger));
    params.append("min_fare", String(minFare));
    params.append("max_fare", String(maxFare));
    if (selectedHour) params.append("hours", selectedHour);
    if (selectedMonth) params.append("months", selectedMonth);
    return params.toString();
  }, [startDate, endDate, minPassenger, maxPassenger, minFare, maxFare, selectedHour, selectedMonth]);

  // Data Fetcher
  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    const query = getQueryString();
    const host = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

    try {
      // Fetch concurrently to save roundtrip time
      const [resKpis, resCharts, resMap, resSummary] = await Promise.all([
        fetch(`${host}/dashboard?${query}`),
        fetch(`${host}/charts?${query}`),
        fetch(`${host}/map?${query}&max_points=3000`), // sample size 3k for snappiness
        fetch(`${host}/summary?${query}`)
      ]);

      if (!resKpis.ok || !resCharts.ok || !resMap.ok || !resSummary.ok) {
        throw new Error("One or more dashboard API endpoints failed to respond.");
      }

      const dataKpis = await resKpis.json();
      const dataCharts = await resCharts.json();
      const dataMap = await resMap.json();
      const dataSummary = await resSummary.json();

      setKpis(dataKpis);
      setCharts(dataCharts);
      setMapPoints(dataMap);
      setInsights(dataSummary.insights || []);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || "Failed to communicate with local FastAPI server. Please run `uvicorn main:app` on port 8000.");
    } finally {
      setIsLoading(false);
    }
  }, [getQueryString]);

  // Trigger load on filter update
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Toggle Theme
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    if (newTheme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
    }
  };

  // Export PDF Report (backend download)
  const handleExportPDF = () => {
    const query = getQueryString();
    const host = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
    window.open(`${host}/export?${query}`, "_blank");
  };

  // Client-side CSV Download
  const handleDownloadCSV = () => {
    if (mapPoints.length === 0) return;
    const headers = "Longitude,Latitude,Fare,Passengers,Hour,Type\n";
    const rows = mapPoints.map(p => `${p.lng},${p.lat},${p.fare},${p.passengers},${p.hour},${p.type}`).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `uber_dispatch_telemetry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Recharts colors
  const chartColors = {
    amber: "#F5A623",
    cyan: "#06B6D4",
    indigo: "#6366F1",
    emerald: "#10B981",
    rose: "#F43F5E",
    gray: "#64748B",
    pie: ["#F5A623", "#06B6D4", "#6366F1", "#10B981", "#EC4899", "#8B5CF6"]
  };

  // Custom tooltips styling
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 bg-zinc-950/90 text-zinc-100 border border-zinc-800 rounded-lg shadow-xl text-xs font-sans backdrop-blur-md">
          <p className="font-bold text-zinc-300 border-b border-zinc-800 pb-1.5 mb-1.5">{label}</p>
          {payload.map((pld: any, idx: number) => (
            <p key={idx} className="flex gap-4 justify-between font-mono" style={{ color: pld.color || pld.fill }}>
              <span>{pld.name}:</span>
              <span className="font-bold">
                {pld.name.includes("Revenue") || pld.name.includes("Fare") ? `$${Number(pld.value).toFixed(2)}` : Number(pld.value).toLocaleString()}
              </span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Top Header Console Bar */}
      <header className="border-b border-border/40 px-6 py-4 glass-panel backdrop-blur-md sticky top-0 z-40 w-full flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4.5 w-4.5" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-foreground text-background flex items-center justify-center font-display font-bold text-base dark:bg-white dark:text-black">
              U
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold tracking-tight text-sm">UBER ANALYTICS CONSOLE</span>
              <span className="text-[10px] font-mono text-muted-foreground">FLIGHT DECK // LIVE DATA FEED</span>
            </div>
          </div>
        </div>

        {/* Global Toolbar Action buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-lg border border-border bg-card/40 backdrop-blur-sm hover:bg-card hover:border-accent/40 text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title="Toggle Visual Theme"
          >
            {theme === "dark" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
          
          <button
            onClick={handleDownloadCSV}
            disabled={isLoading || mapPoints.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card/40 backdrop-blur-sm text-xs font-semibold hover:bg-card hover:border-accent/40 disabled:opacity-50 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" /> Export CSV
          </button>

          <button
            onClick={handleExportPDF}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-foreground text-background dark:bg-white dark:text-black text-xs font-semibold hover:bg-foreground/90 transition-all cursor-pointer"
          >
            <Download className="h-4 w-4" /> Download PDF Report
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col p-6 max-w-[1600px] w-full mx-auto gap-6">
        
        {/* Error Alert Box */}
        {apiError && (
          <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-red-400 text-sm flex items-start gap-3 shadow-md">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h5 className="font-bold mb-0.5">Connection Error</h5>
              <p className="opacity-90">{apiError}</p>
            </div>
            <button
              onClick={fetchDashboardData}
              className="p-1 rounded hover:bg-red-500/10 text-red-400 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Global Filter Bar */}
        <section className="rounded-xl border border-border/40 glass-card p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border/20 pb-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4.5 w-4.5 text-accent" />
              <h3 className="font-display font-semibold text-sm">Operations Query Filters</h3>
            </div>
            <button
              onClick={() => setIsFilterExpanded(!isFilterExpanded)}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {isFilterExpanded ? "Collapse Filters" : "Expand Filters"}
            </button>
          </div>

          {isFilterExpanded && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4.5">
              
              {/* Datepicker Filters */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Pickup Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={startDate}
                    min="2009-01-01"
                    max="2015-06-30"
                    onChange={(e) => setStartDate(e.target.value)}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs font-mono focus:border-accent outline-none"
                  />
                  <input
                    type="date"
                    value={endDate}
                    min="2009-01-01"
                    max="2015-06-30"
                    onChange={(e) => setEndDate(e.target.value)}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs font-mono focus:border-accent outline-none"
                  />
                </div>
              </div>

              {/* Passengers Filters */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" /> Passenger Capacity
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={minPassenger}
                    onChange={(e) => setMinPassenger(Number(e.target.value))}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs focus:border-accent outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>Min: {n}</option>
                    ))}
                  </select>
                  <select
                    value={maxPassenger}
                    onChange={(e) => setMaxPassenger(Number(e.target.value))}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs focus:border-accent outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>Max: {n}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fare Slider/Bound Filters */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1">
                  <DollarSign className="h-3 w-3" /> Fare Boundaries ($)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={minFare}
                    min="0"
                    onChange={(e) => setMinFare(Number(e.target.value))}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs font-mono focus:border-accent outline-none"
                    placeholder="Min Fare"
                  />
                  <input
                    type="number"
                    value={maxFare}
                    min="0"
                    onChange={(e) => setMaxFare(Number(e.target.value))}
                    className="p-2 rounded-lg border border-border bg-background/50 text-xs font-mono focus:border-accent outline-none"
                    placeholder="Max Fare"
                  />
                </div>
              </div>

              {/* Hourly Multi-Filters */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Peak Hour Target
                </label>
                <select
                  value={selectedHour}
                  onChange={(e) => setSelectedHour(e.target.value)}
                  className="p-2 rounded-lg border border-border bg-background/50 text-xs focus:border-accent outline-none"
                >
                  <option value="">All Hours (00-23)</option>
                  {Array.from({ length: 24 }).map((_, h) => (
                    <option key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</option>
                  ))}
                </select>
              </div>

              {/* Monthly Multi-Filters */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1">
                  <ListFilter className="h-3 w-3" /> Month Window
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="p-2 rounded-lg border border-border bg-background/50 text-xs focus:border-accent outline-none"
                >
                  <option value="">All Months</option>
                  {[
                    "January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"
                  ].map((m, idx) => (
                    <option key={m} value={String(idx + 1)}>{m}</option>
                  ))}
                </select>
              </div>

            </div>
          )}
        </section>

        {/* Top KPI Cards Deck */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Total Volume", value: kpis.total_trips, suffix: " trips", dec: 0 },
            { label: "Average Fare", value: kpis.avg_fare, prefix: "$", dec: 2 },
            { label: "Total Revenue", value: kpis.total_revenue, prefix: "$", dec: 2 },
            { label: "Avg Passenger Size", value: kpis.avg_passengers, dec: 2 },
            { label: "Highest Fare Outlier", value: kpis.highest_fare, prefix: "$", dec: 2 },
            { label: "Lowest Fare Cleaned", value: kpis.lowest_fare, prefix: "$", dec: 2 },
          ].map((card, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-border/40 glass-card flex flex-col gap-1 hover:border-accent/40 transition-colors shadow-sm relative overflow-hidden">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{card.label}</span>
              {isLoading ? (
                <div className="h-7 w-24 bg-muted rounded animate-pulse my-1" />
              ) : (
                <div className="text-xl sm:text-2xl font-display font-extrabold tracking-tight">
                  <AnimatedCounter 
                    value={card.value} 
                    prefix={card.prefix} 
                    suffix={card.suffix} 
                    decimals={card.dec} 
                  />
                </div>
              )}
              {/* Subtle accent border line inside each card */}
              <div className="absolute left-0 bottom-0 right-0 h-0.5 bg-gradient-to-r from-pickup/20 to-dropoff/20" />
            </div>
          ))}
        </section>

        {/* Map & Insights Double Deck */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Mapping Control Panel (8cols) */}
          <div className="lg:col-span-8 h-[460px] lg:h-[500px]">
            {isLoading ? (
              <div className="h-full w-full bg-card/30 border border-border rounded-xl flex items-center justify-center animate-pulse">
                <span className="text-muted-foreground text-sm font-mono">Simulating map layers...</span>
              </div>
            ) : (
              <MapConsole points={mapPoints} />
            )}
          </div>

          {/* AI Insights & Quick Recommendations Panel (4cols) */}
          <div className="lg:col-span-4 rounded-xl border border-border/40 glass-card p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 border-b border-border/20 pb-3">
              <Sparkles className="h-4.5 w-4.5 text-accent animate-pulse" />
              <h3 className="font-display font-bold text-sm tracking-tight">AI Fleet Operations Insights</h3>
            </div>
            
            <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-1">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex gap-2">
                    <div className="h-4 w-4 bg-muted rounded-full animate-pulse mt-0.5 shrink-0" />
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="h-3 w-full bg-muted rounded animate-pulse" />
                      <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
                    </div>
                  </div>
                ))
              ) : insights.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                  <AlertTriangle className="h-8 w-8 mb-2 opacity-50" />
                  <p className="text-xs font-mono">No telemetry matching query.</p>
                </div>
              ) : (
                insights.map((ins, idx) => {
                  const cleanedHtml = ins
                    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
                  return (
                    <div key={idx} className="flex gap-3 text-xs leading-relaxed border-b border-border/10 pb-3 last:border-0 last:pb-0">
                      <div className="h-5 w-5 rounded bg-accent/10 flex items-center justify-center text-accent shrink-0 font-bold mt-0.5">
                        {idx + 1}
                      </div>
                      <p 
                        className="text-muted-foreground"
                        dangerouslySetInnerHTML={{ __html: cleanedHtml }} 
                      />
                    </div>
                  );
                })
              )}
            </div>
            
            <div className="p-3 bg-muted/30 border border-border/20 rounded-lg text-[10px] font-mono text-muted-foreground">
              ⚡ Metrics refreshed automatically dynamically on filter adjust.
            </div>
          </div>

        </section>

        {/* Recharts Consolidated Dash Deck */}
        <section className="flex flex-col gap-6">
          <div className="border-b border-border/20 pb-2">
            <h3 className="font-display font-bold text-lg tracking-tight">Interactive Analytic Visualizations</h3>
            <p className="text-xs text-muted-foreground">Detailed telemetry distributions mapping passenger profiles, dates, and fare ranges.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Chart 1: Trips per Hour */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">1. Hourly Trip Demand Volume</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.hourly_trips}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="hour" stroke="#64748B" fontSize={10} tickFormatter={(h) => `${String(h).padStart(2, "0")}h`} />
                      <YAxis stroke="#64748B" fontSize={10} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="trips" name="Ride Volume" fill={chartColors.amber} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 2: Trips per Day of Week */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">2. Weekday Trip Demand Volume</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.daily_trips}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="day_name" stroke="#64748B" fontSize={10} tickFormatter={(day) => day.slice(0, 3)} />
                      <YAxis stroke="#64748B" fontSize={10} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="trips" name="Ride Volume" fill={chartColors.cyan} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 3: Trips per Month */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">3. Monthly Trip Demand Volume</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.monthly_trips}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="month_name" stroke="#64748B" fontSize={10} tickFormatter={(m) => m.slice(0, 3)} />
                      <YAxis stroke="#64748B" fontSize={10} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="trips" name="Ride Volume" fill={chartColors.indigo} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 4: Fare Distribution Histogram */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">4. Fare Distribution Histogram</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.fare_distribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="fare_bin" stroke="#64748B" fontSize={8} tickLine={false} />
                      <YAxis stroke="#64748B" fontSize={10} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="count" name="Ride Frequency" fill={chartColors.amber} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 5: Average Fare by Passenger Count */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">5. Average Fare by Passenger Count</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.fare_by_passenger}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="passenger_count" stroke="#64748B" fontSize={10} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(f) => `$${f}`} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="avg_fare" name="Average Fare" fill={chartColors.rose} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 6: Revenue Trend */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">6. Revenue Timeline Trend</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.revenue_trend}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartColors.cyan} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={chartColors.cyan} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="label" stroke="#64748B" fontSize={9} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(val) => `$${val}`} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Area type="monotone" dataKey="revenue" name="Daily Revenue" stroke={chartColors.cyan} fillOpacity={1} fill="url(#colorRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 7: Passenger Count Distribution */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">7. Passenger Volume Distribution</h4>
              <div className="h-60 w-full flex items-center justify-center">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.passenger_distribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="count"
                        nameKey="passenger_count"
                      >
                        {charts.passenger_distribution.map((entry: any, index: number) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={chartColors.pie[index % chartColors.pie.length]} 
                            name={`${entry.passenger_count} Passenger(s)`}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 8: Monthly Revenue */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">8. Revenue Profile per Month</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.monthly_revenue}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="month_name" stroke="#64748B" fontSize={10} tickFormatter={(m) => m.slice(0, 3)} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(v) => `$${v}`} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="revenue" name="Revenue Collected" fill={chartColors.emerald} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 9: Hourly Revenue */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">9. Revenue Profile per Hour</h4>
              <div className="h-60 w-full">
                {isLoading ? (
                  <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.hourly_revenue}>
                      <defs>
                        <linearGradient id="colorHourRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartColors.amber} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={chartColors.amber} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="hour" stroke="#64748B" fontSize={10} tickFormatter={(h) => `${String(h).padStart(2, "0")}h`} />
                      <YAxis stroke="#64748B" fontSize={10} tickFormatter={(v) => `$${v}`} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Area type="monotone" dataKey="revenue" name="Hourly Revenue" stroke={chartColors.amber} fillOpacity={1} fill="url(#colorHourRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 10: Weekend vs Weekday Analysis */}
            <div className="rounded-xl border border-border/40 glass-card p-4.5 flex flex-col gap-3 md:col-span-2 lg:col-span-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">10. Fleet Segment Performance: Weekday vs Weekend</h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                {/* Visual Chart */}
                <div className="h-56 w-full flex items-center justify-center">
                  {isLoading ? (
                    <div className="h-full w-full bg-muted/20 rounded animate-pulse" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={charts.weekend_vs_weekday} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.03)" />
                        <XAxis type="number" stroke="#64748B" fontSize={10} />
                        <YAxis dataKey="type" type="category" stroke="#64748B" fontSize={10} />
                        <Tooltip content={<CustomChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey="trips" name="Ride Volume" fill={chartColors.cyan} radius={[0, 4, 4, 0]} />
                        <Bar dataKey="revenue" name="Total Revenue ($)" fill={chartColors.indigo} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
                
                {/* Stats list */}
                <div className="grid grid-cols-2 gap-4">
                  {charts.weekend_vs_weekday.map((item: any, idx: number) => (
                    <div key={idx} className="p-4 bg-muted/30 border border-border/20 rounded-xl flex flex-col gap-1.5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{item.type} Profile</span>
                      <div className="text-lg font-bold font-display">{item.trips.toLocaleString()} trips</div>
                      <div className="text-sm font-mono text-emerald-500 font-bold">${item.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                      <div className="text-xs text-muted-foreground">Avg Fare: ${item.avg_fare.toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </section>

      </div>

      {/* Footer console */}
      <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground mt-12 glass-panel">
        <div className="max-w-[1600px] w-full mx-auto flex flex-col sm:flex-row items-center justify-between px-6 gap-4">
          <p>© {new Date().getFullYear()} Uber Analytics Console. Built for engineering portfolio validation.</p>
          <div className="font-mono text-[10px] flex gap-2">
            <span>SECURE LINK</span>
            <span>//</span>
            <span>UVICORN PORT: 8000</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
