"use client";

import { useState, useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MapPoint {
  lat: number;
  lng: number;
  fare: number;
  passengers: number;
  hour: number;
  type: "pickup" | "dropoff";
}

interface MapConsoleProps {
  points: MapPoint[];
}

export default function MapConsole({ points }: MapConsoleProps) {
  const [layerType, setLayerType] = useState<"pickup" | "dropoff" | "both">("both");
  const [visMode, setVisMode] = useState<"density" | "routes">("density");
  const [mapReady, setMapReady] = useState(false);

  // NYC Center
  const center: [number, number] = [40.730610, -73.935242];

  useEffect(() => {
    // Correct Leaflet asset paths in NextJS
    setMapReady(true);
  }, []);

  if (!mapReady) {
    return (
      <div className="h-full w-full bg-card/40 rounded-xl border border-border flex items-center justify-center animate-pulse">
        <span className="text-muted-foreground text-sm font-mono">Initializing Telematics Map...</span>
      </div>
    );
  }

  // Split points into pickups and dropoffs
  // Note: first half of array is pickups, second half is dropoffs
  const halfway = points.length / 2;
  const pickups = points.filter(p => p.type === "pickup");
  const dropoffs = points.filter(p => p.type === "dropoff");

  // Reconstruct routes
  const routes = [];
  const routeCount = Math.min(pickups.length, dropoffs.length);
  for (let i = 0; i < routeCount; i++) {
    routes.push({
      id: i,
      from: [pickups[i].lat, pickups[i].lng] as [number, number],
      to: [dropoffs[i].lat, dropoffs[i].lng] as [number, number],
      fare: pickups[i].fare,
      passengers: pickups[i].passengers,
      hour: pickups[i].hour,
    });
  }

  // Filter markers based on toggle settings
  const showPickups = layerType === "pickup" || layerType === "both";
  const showDropoffs = layerType === "dropoff" || layerType === "both";

  return (
    <div className="relative h-full w-full flex flex-col rounded-xl overflow-hidden border border-border bg-card/30 backdrop-blur-sm shadow-xl">
      {/* Floating Control Panel */}
      <div className="absolute top-4 left-4 z-[999] glass-panel p-3.5 rounded-xl border border-border/60 flex flex-col gap-3 max-w-[280px]">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Logistics Overlay</span>
          <h4 className="text-xs font-bold font-display tracking-tight text-foreground">Spatial Control Deck</h4>
        </div>
        
        {/* Layer Toggle */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] text-muted-foreground">Visualization Layers</label>
          <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/40 text-[11px] font-semibold text-center">
            <button
              onClick={() => setLayerType("pickup")}
              className={`py-1 rounded-md transition-all ${layerType === "pickup" ? "bg-card text-pickup shadow-sm" : "hover:text-foreground"}`}
            >
              Pickups
            </button>
            <button
              onClick={() => setLayerType("dropoff")}
              className={`py-1 rounded-md transition-all ${layerType === "dropoff" ? "bg-card text-dropoff shadow-sm" : "hover:text-foreground"}`}
            >
              Dropoffs
            </button>
            <button
              onClick={() => setLayerType("both")}
              className={`py-1 rounded-md transition-all ${layerType === "both" ? "bg-card text-foreground shadow-sm" : "hover:text-foreground"}`}
            >
              Both
            </button>
          </div>
        </div>

        {/* Vis Mode Toggle */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] text-muted-foreground">Display Profile</label>
          <div className="grid grid-cols-2 gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/40 text-[11px] font-semibold text-center">
            <button
              onClick={() => setVisMode("density")}
              className={`py-1 rounded-md transition-all ${visMode === "density" ? "bg-card text-foreground shadow-sm" : "hover:text-foreground"}`}
            >
              Circle Nodes
            </button>
            <button
              onClick={() => setVisMode("routes")}
              className={`py-1 rounded-md transition-all ${visMode === "routes" ? "bg-card text-foreground shadow-sm" : "hover:text-foreground"}`}
            >
              Flow Vectors
            </button>
          </div>
        </div>

        <div className="text-[10px] text-muted-foreground/80 font-mono flex justify-between border-t border-border/40 pt-2.5">
          <span>Active Nodes:</span>
          <span className="font-bold text-foreground">
            {visMode === "routes" ? routes.length.toLocaleString() : ((showPickups ? pickups.length : 0) + (showDropoffs ? dropoffs.length : 0)).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Map Viewport */}
      <div className="flex-1 z-0 w-full h-full relative">
        <MapContainer
          center={center}
          zoom={12}
          zoomControl={false}
          className="h-full w-full bg-background"
        >
          {/* Zoom Controls at bottom-right for clean UI */}
          <ZoomControl position="bottomright" />

          {/* Premium Dark Theme Map Tiles */}
          <TileLayer
            attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          {/* Density Vis Mode */}
          {visMode === "density" && (
            <>
              {/* Pickup Markers (Amber) */}
              {showPickups && pickups.map((pt, idx) => {
                // Radius based on fare (scaled)
                const radius = Math.min(Math.max(pt.fare / 4, 3.5), 14);
                return (
                  <CircleMarker
                    key={`pickup-${idx}`}
                    center={[pt.lat, pt.lng]}
                    radius={radius}
                    fillColor="#F5A623"
                    fillOpacity={0.45}
                    color="#F5A623"
                    weight={1.2}
                  >
                    <Tooltip sticky>
                      <div className="p-1 font-sans text-xs bg-zinc-900 text-zinc-100 rounded border border-zinc-700">
                        <div className="font-bold text-pickup">Pickup Node</div>
                        <div>Fare Amount: <span className="font-mono">${pt.fare.toFixed(2)}</span></div>
                        <div>Passengers: <span className="font-mono">{pt.passengers}</span></div>
                        <div>Pickup Hour: <span className="font-mono">{String(pt.hour).padStart(2, "0")}:00</span></div>
                      </div>
                    </Tooltip>
                  </CircleMarker>
                );
              })}

              {/* Drop-off Markers (Cyan) */}
              {showDropoffs && dropoffs.map((pt, idx) => {
                const radius = Math.min(Math.max(pt.fare / 4, 3.5), 14);
                return (
                  <CircleMarker
                    key={`dropoff-${idx}`}
                    center={[pt.lat, pt.lng]}
                    radius={radius}
                    fillColor="#06B6D4"
                    fillOpacity={0.45}
                    color="#06B6D4"
                    weight={1.2}
                  >
                    <Tooltip sticky>
                      <div className="p-1 font-sans text-xs bg-zinc-900 text-zinc-100 rounded border border-zinc-700">
                        <div className="font-bold text-dropoff">Dropoff Node</div>
                        <div>Fare Amount: <span className="font-mono">${pt.fare.toFixed(2)}</span></div>
                        <div>Passengers: <span className="font-mono">{pt.passengers}</span></div>
                        <div>Dropoff Hour: <span className="font-mono">{String(pt.hour).padStart(2, "0")}:00</span></div>
                      </div>
                    </Tooltip>
                  </CircleMarker>
                );
              })}
            </>
          )}

          {/* Route Vectors Vis Mode */}
          {visMode === "routes" && routes.slice(0, 1000).map((rt) => (
            <Polyline
              key={`route-${rt.id}`}
              positions={[rt.from, rt.to]}
              pathOptions={{
                color: rt.fare > 25 ? "#F5A623" : "#06B6D4", // Gold for high-value trips, Cyan for normal
                weight: 1.2,
                opacity: 0.35,
              }}
            >
              <Tooltip sticky>
                <div className="p-1 font-sans text-xs bg-zinc-900 text-zinc-100 rounded border border-zinc-700">
                  <div className="font-bold text-amber-400">Telematic Vector</div>
                  <div>Fare Value: <span className="font-mono">${rt.fare.toFixed(2)}</span></div>
                  <div>Passenger Volume: <span className="font-mono">{rt.passengers}</span></div>
                  <div>Dispatch Hour: <span className="font-mono">{rt.hour}:00</span></div>
                </div>
              </Tooltip>
            </Polyline>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
