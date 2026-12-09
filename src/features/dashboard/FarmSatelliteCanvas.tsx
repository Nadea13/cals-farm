"use client";

import "leaflet/dist/leaflet.css";
import type * as LeafletNS from "leaflet";
import { Map as MapIcon, Maximize2, Minus, Plus, Satellite } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Plot } from "@/db/types";
import type { GeoPoint } from "@/domain/geoArea";

interface FarmSatelliteCanvasProps {
  plots: Plot[];
  selectedPlotId: string;
  onSelectPlot: (plotId: string) => void;
  defaultCenter: GeoPoint;
}

type BaseLayerKind = "satellite" | "street";

const TILE_LAYERS: Record<
  BaseLayerKind,
  { url: string; attribution: string; maxZoom: number }
> = {
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap",
    maxZoom: 19,
  },
};

function getFitPadding(): {
  paddingTopLeft: [number, number];
  paddingBottomRight: [number, number];
} {
  if (typeof window !== "undefined" && window.innerWidth >= 1024) {
    return {
      paddingTopLeft: [324, 68],
      paddingBottomRight: [44, 180],
    };
  }
  return {
    paddingTopLeft: [24, 52],
    paddingBottomRight: [56, 24],
  };
}

export function FarmSatelliteCanvas({
  plots,
  selectedPlotId,
  onSelectPlot,
  defaultCenter,
}: FarmSatelliteCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapInstanceRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const overlayGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const hasFramedInitialRef = useRef(false);
  const lastCameraKeyRef = useRef<string>("");
  const lastBreakpointRef = useRef<"desktop" | "mobile" | null>(null);
  const boundedPlotsRef = useRef<Plot[]>([]);
  const selectedPlotIdRef = useRef(selectedPlotId);
  selectedPlotIdRef.current = selectedPlotId;
  const defaultCenterRef = useRef(defaultCenter);
  defaultCenterRef.current = defaultCenter;

  const onSelectPlotRef = useRef(onSelectPlot);
  onSelectPlotRef.current = onSelectPlot;

  const [baseLayer, setBaseLayer] = useState<BaseLayerKind>("satellite");
  const [mapReady, setMapReady] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncTheme = () => {
      setIsDarkTheme(document.documentElement.dataset.theme === "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const boundedPlots = useMemo(
    () => plots.filter((p) => p.isActive && (p.boundaryPoints?.length ?? 0) >= 3),
    [plots]
  );
  boundedPlotsRef.current = boundedPlots;

  // Initialize Leaflet dynamically (strictly client-side to avoid SSR window errors)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    const init = async () => {
      const L = await import("leaflet");
      if (cancelled || !mapContainerRef.current) return;

      leafletRef.current = L;
      const map = L.map(mapContainerRef.current, {
        center: [defaultCenter.lat, defaultCenter.lng],
        zoom: 16,
        zoomControl: false,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      const cfg = TILE_LAYERS[baseLayer];
      const tiles = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(map);

      const overlayGroup = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      tileLayerRef.current = tiles;
      overlayGroupRef.current = overlayGroup;
      hasFramedInitialRef.current = false;
      lastCameraKeyRef.current = "";
      setMapReady(true);

      setTimeout(() => {
        if (!cancelled) {
          map.invalidateSize();
        }
      }, 150);

      if (typeof ResizeObserver !== "undefined") {
        lastBreakpointRef.current =
          typeof window !== "undefined" && window.innerWidth >= 1024 ? "desktop" : "mobile";
        resizeObserver = new ResizeObserver(() => {
          if (cancelled) return;
          map.invalidateSize({ pan: false });
          const nextBp =
            typeof window !== "undefined" && window.innerWidth >= 1024 ? "desktop" : "mobile";
          if (lastBreakpointRef.current !== nextBp) {
            lastBreakpointRef.current = nextBp;
            const currentPlots = boundedPlotsRef.current;
            const selPlot = currentPlots.find((p) => p.id === selectedPlotIdRef.current);
            const targetCoords =
              selPlot?.boundaryPoints && selPlot.boundaryPoints.length >= 3
                ? selPlot.boundaryPoints.map((pt) => [pt.lat, pt.lng] as [number, number])
                : currentPlots.flatMap((p) =>
                    (p.boundaryPoints ?? []).map((pt) => [pt.lat, pt.lng] as [number, number])
                  );
            if (targetCoords.length >= 3) {
              map.fitBounds(L.latLngBounds(targetCoords), {
                ...getFitPadding(),
                maxZoom: 17,
              });
            } else {
              map.setView(
                [defaultCenterRef.current.lat, defaultCenterRef.current.lng],
                16
              );
            }
          }
        });
        resizeObserver.observe(mapContainerRef.current);
      }
    };

    init();

    return () => {
      cancelled = true;
      setMapReady(false);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
      leafletRef.current = null;
      hasFramedInitialRef.current = false;
      lastCameraKeyRef.current = "";
    };
    // Intentionally mount Leaflet once; baseLayer & polygons update in dedicated effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch satellite/street tile layers cleanly
  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[baseLayer];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
  }, [baseLayer, mapReady]);

  // Render real plot boundary polygons + corner vertices + labels, and focus selected plot
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const group = overlayGroupRef.current;
    if (!L || !map || !group || !mapReady) return;

    group.clearLayers();

    const strokeColor = !isDarkTheme && baseLayer === "street" ? "#4d7a22" : "#d4f379";

    boundedPlots.forEach((plot) => {
      const pts = plot.boundaryPoints ?? [];
      if (pts.length < 3) return;

      const isSelected = plot.id === selectedPlotId;
      const latLngs = pts.map((pt) => [pt.lat, pt.lng] as [number, number]);

      const polygon = L.polygon(latLngs, {
        color: strokeColor,
        weight: isSelected ? 3 : 2,
        opacity: isSelected ? 1 : 0.72,
        fillColor: strokeColor,
        fillOpacity: isSelected ? (!isDarkTheme && baseLayer === "street" ? 0.2 : 0.24) : 0.09,
      }).addTo(group);

      polygon.on("click", () => {
        onSelectPlotRef.current(plot.id);
      });

      const labelEl = document.createElement("span");
      labelEl.textContent = plot.name;
      polygon.bindTooltip(labelEl, {
        permanent: true,
        direction: "center",
        className: isSelected ? "cals-plot-label is-selected" : "cals-plot-label",
      });

      pts.forEach((pt) => {
        L.circleMarker([pt.lat, pt.lng], {
          radius: isSelected ? 4.5 : 3,
          color: isSelected ? "#ffffff" : "rgba(255,255,255,0.8)",
          weight: isSelected ? 2 : 1.5,
          fillColor: strokeColor,
          fillOpacity: isSelected ? 1 : 0.85,
          interactive: false,
        }).addTo(group);
      });
    });

    const selectedBounded = boundedPlots.find((p) => p.id === selectedPlotId);
    const boundarySignature = boundedPlots
      .map((p) => `${p.id}:${p.boundaryPoints?.length ?? 0}:${p.updatedAt ?? ""}`)
      .join("|");
    const cameraKey = `${selectedPlotId}::${boundarySignature}::${defaultCenter.lat},${defaultCenter.lng}`;

    if (lastCameraKeyRef.current !== cameraKey) {
      lastCameraKeyRef.current = cameraKey;
      const pad = getFitPadding();
      const useFly = hasFramedInitialRef.current;
      hasFramedInitialRef.current = true;

      if (selectedBounded?.boundaryPoints && selectedBounded.boundaryPoints.length >= 3) {
        const bounds = L.latLngBounds(
          selectedBounded.boundaryPoints.map((pt) => [pt.lat, pt.lng] as [number, number])
        );
        if (useFly) {
          map.flyToBounds(bounds, { ...pad, maxZoom: 17, duration: 0.65 });
        } else {
          map.fitBounds(bounds, { ...pad, maxZoom: 17 });
        }
      } else if (boundedPlots.length > 0) {
        const allCoords = boundedPlots.flatMap((p) =>
          (p.boundaryPoints ?? []).map((pt) => [pt.lat, pt.lng] as [number, number])
        );
        const allBounds = L.latLngBounds(allCoords);
        if (useFly) {
          map.flyToBounds(allBounds, { ...pad, maxZoom: 17, duration: 0.65 });
        } else {
          map.fitBounds(allBounds, { ...pad, maxZoom: 17 });
        }
      } else {
        map.setView([defaultCenter.lat, defaultCenter.lng], 16);
      }
    }
  }, [boundedPlots, selectedPlotId, defaultCenter.lat, defaultCenter.lng, mapReady, baseLayer, isDarkTheme]);

  const handleFitAll = useCallback(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    const pad = getFitPadding();
    if (boundedPlots.length > 0) {
      const allCoords = boundedPlots.flatMap((p) =>
        (p.boundaryPoints ?? []).map((pt) => [pt.lat, pt.lng] as [number, number])
      );
      map.flyToBounds(L.latLngBounds(allCoords), {
        ...pad,
        maxZoom: 17,
        duration: 0.55,
      });
    } else {
      map.flyTo([defaultCenter.lat, defaultCenter.lng], 16, { duration: 0.55 });
    }
  }, [boundedPlots, defaultCenter.lat, defaultCenter.lng]);

  return (
    <div data-layer={baseLayer} className="cals-map-canvas relative h-full w-full overflow-hidden">
      {/* Strictly isolated Leaflet pane container so it never overlaps navbar, dock, or sheets */}
      <div className="isolate relative h-full w-full overflow-hidden">
        <div
          ref={mapContainerRef}
          aria-label="แผนที่ดาวเทียมแสดงขอบแปลงจริง"
          className="h-full w-full"
        />
      </div>

      {/* Top-right layer toggle & fit-all control */}
      <div className="pointer-events-auto absolute top-3 right-3 z-10 flex items-center gap-2 sm:top-5 sm:right-5">
        <button
          type="button"
          onClick={() => setBaseLayer((prev) => (prev === "satellite" ? "street" : "satellite"))}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] px-3 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
          title={baseLayer === "satellite" ? "สลับเป็นแผนที่ถนน" : "สลับเป็นภาพดาวเทียม"}
        >
          {baseLayer === "satellite" ? (
            <>
              <Satellite aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>ดาวเทียม</span>
            </>
          ) : (
            <>
              <MapIcon aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>แผนที่</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleFitAll}
          title="ดูทุกแปลง"
          aria-label="ดูทุกแปลง"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
        >
          <Maximize2 aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
        </button>
      </div>

      {/* Zoom controls: bottom-right on mobile, cleanly below top-right pill on desktop */}
      <div className="pointer-events-auto absolute right-3 bottom-3 z-10 flex flex-col gap-1.5 lg:top-16 lg:right-5 lg:bottom-auto">
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomIn()}
          aria-label="ซูมเข้า"
          title="ซูมเข้า"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
        >
          <Plus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomOut()}
          aria-label="ซูมออก"
          title="ซูมออก"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
        >
          <Minus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
