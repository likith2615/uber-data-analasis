"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Activity, Map, BarChart3, Database, ShieldAlert, Sparkles } from "lucide-react";

export default function Home() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { y: 24, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring" as const,
        stiffness: 100,
        damping: 15,
      },
    },
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-background text-foreground">
      {/* Dynamic Animated Grid Background */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] dark:bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)]" />

      {/* Floating Accent Glowing Spheres */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-pickup/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-dropoff/10 blur-[120px] pointer-events-none" />

      {/* Top Navigation */}
      <header className="relative z-10 w-full border-b border-border/40 px-6 py-4 glass-panel backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-foreground text-background flex items-center justify-center font-display font-bold text-lg dark:bg-white dark:text-black">
              U
            </div>
            <span className="font-display font-bold tracking-tight text-lg">
              UBER <span className="text-accent">ANALYTICS</span>
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-foreground text-background text-sm font-semibold transition-all hover:bg-foreground/90 dark:bg-white dark:text-black hover:scale-[1.02]"
            >
              Console <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-7xl mx-auto w-full">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full"
        >
          {/* Left Column Text details */}
          <div className="lg:col-span-7 flex flex-col items-start text-left gap-6">
            <motion.div 
              variants={itemVariants} 
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-accent/20 bg-accent/5 text-xs text-accent font-semibold tracking-wide uppercase"
            >
              <Sparkles className="h-3.5 w-3.5" /> Cleaned Kaggle NYC Fares Dataset
            </motion.div>
            
            <motion.h1 
              variants={itemVariants}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-foreground"
            >
              Real-time Fleet <br />
              <span className="bg-gradient-to-r from-pickup to-dropoff bg-clip-text text-transparent">
                Telematic Intelligence
              </span>
            </motion.h1>
            
            <motion.p 
              variants={itemVariants}
              className="text-muted-foreground text-base sm:text-lg max-w-xl leading-relaxed font-sans"
            >
              An executive-grade logistics control system analyzing 200,000+ ride transactions. Deep dive into revenue flows, hourly spatial density heatmaps, and routing economics.
            </motion.p>
            
            <motion.div 
              variants={itemVariants}
              className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto pt-2"
            >
              <Link
                href="/dashboard"
                className="flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-foreground text-background font-semibold transition-all hover:bg-foreground/90 dark:bg-white dark:text-black hover:scale-[1.02] shadow-lg shadow-black/10 dark:shadow-white/5"
              >
                Launch Operations Dashboard <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <a
                href="https://www.kaggle.com/datasets/yasserh/uber-fares-dataset"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 h-12 px-6 rounded-lg border border-border bg-card/40 backdrop-blur-sm text-sm font-semibold transition-all hover:bg-card hover:border-accent/40"
              >
                <Database className="h-4 w-4 text-muted-foreground" /> Kaggle Source Data
              </a>
            </motion.div>

            {/* Quick Stat Cards */}
            <motion.div 
              variants={itemVariants}
              className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full mt-6"
            >
              {[
                { label: "Analyzed Volume", val: "194,777", sub: "Clean NYC Trips", icon: Activity },
                { label: "Aggregated Revenue", val: "$2.20M", sub: "Historical Fares", icon: BarChart3 },
                { label: "Spatial Points", val: "389K+", sub: "Pickups & Dropoffs", icon: Map },
                { label: "API Latency", val: "< 45ms", sub: "P99 Response", icon: ShieldAlert },
              ].map((stat, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border/40 glass-card flex flex-col gap-1.5 hover:border-accent/30 transition-colors">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] uppercase font-bold tracking-wider">{stat.label}</span>
                    <stat.icon className="h-4 w-4 opacity-75" />
                  </div>
                  <div className="text-xl font-display font-bold tracking-tight">{stat.val}</div>
                  <div className="text-[11px] text-muted-foreground">{stat.sub}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right Column Interactive Mockup */}
          <motion.div 
            variants={itemVariants}
            className="lg:col-span-5 relative w-full flex justify-center"
          >
            {/* Background glowing panel shadow */}
            <div className="absolute inset-0 bg-gradient-to-tr from-pickup/20 to-dropoff/20 rounded-2xl blur-3xl opacity-50" />
            
            {/* Visual Glass Deck */}
            <div className="relative w-full max-w-md aspect-[4/3] rounded-2xl border border-border/60 glass-panel p-5 flex flex-col justify-between overflow-hidden shadow-2xl transition-all duration-500 hover:scale-[1.01] hover:border-accent/30">
              {/* Fake dashboard headers */}
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <div className="h-2 w-2 rounded-full bg-yellow-500" />
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-[11px] text-muted-foreground ml-1.5 font-mono">nyc-fleet-console-v1</span>
                </div>
                <div className="h-4.5 w-16 bg-muted rounded-full" />
              </div>

              {/* Fake Map Grid */}
              <div className="flex-1 my-3 bg-background/50 rounded-lg relative overflow-hidden flex items-center justify-center border border-border/20">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] dark:opacity-5" />
                <div className="absolute top-[40%] left-[30%] w-[8%] h-[8%] rounded-full bg-pickup opacity-80 blur-sm animate-pulse" />
                <div className="absolute top-[35%] left-[35%] w-[6%] h-[6%] rounded-full bg-pickup opacity-70 blur-[2px]" />
                <div className="absolute top-[60%] right-[40%] w-[12%] h-[12%] rounded-full bg-dropoff opacity-75 blur-sm" />
                <svg className="absolute inset-0 w-full h-full stroke-muted-foreground/30 stroke-[1.5] fill-none">
                  <path d="M 50,70 Q 150,20 220,110 T 350,80" />
                  <path d="M 60,110 Q 180,60 200,90 T 310,130" strokeDasharray="4 4" />
                </svg>
                <div className="absolute bottom-3 left-3 flex gap-2">
                  <div className="px-2 py-0.5 rounded text-[10px] font-bold bg-pickup/20 text-pickup border border-pickup/30">PICKUPS</div>
                  <div className="px-2 py-0.5 rounded text-[10px] font-bold bg-dropoff/20 text-dropoff border border-dropoff/30">DROPOFFS</div>
                </div>
              </div>

              {/* Fake Chart Lines */}
              <div className="h-16 flex items-end gap-1.5 pt-1">
                {[40, 25, 60, 45, 75, 50, 90, 65, 80, 55, 70, 95].map((val, idx) => (
                  <div key={idx} className="flex-1 bg-muted rounded-t relative overflow-hidden" style={{ height: `${val}%` }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-accent/20 to-accent/40" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-border/40 py-6 text-center text-xs text-muted-foreground glass-panel">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between px-6 gap-4">
          <p>© {new Date().getFullYear()} Uber Data Analytics. Built for Engineering Portfolio review.</p>
          <div className="flex gap-4">
            <span className="hover:text-accent cursor-pointer">Security Protocol</span>
            <span>•</span>
            <span className="hover:text-accent cursor-pointer">SaaS SLA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
