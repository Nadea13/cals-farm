"use client";

import "leaflet/dist/leaflet.css";
import type * as LeafletNS from "leaflet";
import {
  LocateFixed,
  Map as MapIcon,
  Minus,
  Plus,
  Satellite,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTopSheet } from "@/components/layout/TopSheetContext";
import { formatThaiArea, sqWahToRaiDecimal, sqWahToSqMeters } from "@/domain/area";
import {
  calculateGeodesicAreaSqWah,
  calculatePerimeterMeters,
  calculatePolygonCenter,
  type GeoPoint,
} from "@/domain/geoArea";
import { DEFAULT_THAI_PROVINCE } from "@/domain/thaiCropBenchmarks";

interface MapAreaMeasureModalProps {
  open: boolean;
  onClose: () => void;
  initialPoints?: GeoPoint[];
  defaultCenter?: GeoPoint;
  onApply: (result: { areaSqWah: number; points: GeoPoint[] }) => void;
}

interface SearchHit {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

type BaseLayerKind = "satellite" | "street";

const EXIT_DURATION_MS = 220;
const DEFAULT_THAILAND_CENTER: GeoPoint = {
  lat: DEFAULT_THAI_PROVINCE.latitude,
  lng: DEFAULT_THAI_PROVINCE.longitude,
};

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

export function MapAreaMeasureModal({
  open,
  onClose,
  initialPoints = [],
  defaultCenter = DEFAULT_THAILAND_CENTER,
  onApply,
}: MapAreaMeasureModalProps) {
  const sheetId = useId();
  const { hasProvider, registerSheet } = useTopSheet();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapInstanceRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const overlayGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const shapeLayerRef = useRef<LeafletNS.Polygon | LeafletNS.Polyline | null>(null);

  const [points, setPoints] = useState<GeoPoint[]>(initialPoints);
  const pointsRef = useRef<GeoPoint[]>(points);
  pointsRef.current = points;

  const [dragStats, setDragStats] = useState<{ sqWah: number; perimeterM: number } | null>(null);
  const [baseLayer, setBaseLayer] = useState<BaseLayerKind>("satellite");
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    if (!rendered) return;
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  const isVisible = open || rendered;
  const isClosing = !open && rendered;

  // Sync initialPoints whenever the modal opens cleanly
  useEffect(() => {
    if (!open) return;
    setPoints(initialPoints);
    setDragStats(null);
    setSearchResults([]);
    setStatusMessage(null);
  }, [open, initialPoints]);

  // Register on TopSheetContext stack so top navbar shows X and closes only this sheet
  useEffect(() => {
    if (!open || !hasProvider) return;
    return registerSheet(sheetId, onCloseRef);
  }, [open, hasProvider, registerSheet, sheetId]);

  // Fallback Escape key handler when rendered outside TopSheetProvider
  useEffect(() => {
    if (!open || hasProvider) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hasProvider]);

  // Mount Leaflet dynamically while sheet is visible (keeps map alive during slide-up exit)
  useEffect(() => {
    if (!isVisible || !mapContainerRef.current) return;
    let cancelled = false;

    const init = async () => {
      const L = await import("leaflet");
      if (cancelled || !mapContainerRef.current) return;

      leafletRef.current = L;
      const startCenter = calculatePolygonCenter(initialPoints) ?? defaultCenter;
      const map = L.map(mapContainerRef.current, {
        center: [startCenter.lat, startCenter.lng],
        zoom: 16,
        zoomControl: false,
      });

      const layerCfg = TILE_LAYERS[baseLayer];
      const tiles = L.tileLayer(layerCfg.url, {
        attribution: layerCfg.attribution,
        maxZoom: layerCfg.maxZoom,
      }).addTo(map);

      const overlayGroup = L.layerGroup().addTo(map);

      if (initialPoints.length >= 3) {
        const bounds = L.latLngBounds(initialPoints.map((p) => [p.lat, p.lng] as [number, number]));
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
      }

      map.on("click", (ev: LeafletNS.LeafletMouseEvent) => {
        setPoints((prev) => [...prev, { lat: ev.latlng.lat, lng: ev.latlng.lng }]);
      });

      mapInstanceRef.current = map;
      tileLayerRef.current = tiles;
      overlayGroupRef.current = overlayGroup;

      setTimeout(() => {
        if (!cancelled) {
          map.invalidateSize();
        }
      }, 150);

      // Force initial overlay render once Leaflet finishes mounting
      setPoints((prev) => [...prev]);
    };

    init();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
      shapeLayerRef.current = null;
      leafletRef.current = null;
    };
    // Intentionally re-init only when modal mounts/unmounts; baseLayer switches in its own effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible]);

  // Switch tile layer cleanly without losing drawn polygon
  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[baseLayer];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
  }, [baseLayer]);

  // Re-render polygon, polyline, and draggable numbered pins when points array changes
  useEffect(() => {
    const L = leafletRef.current;
    const group = overlayGroupRef.current;
    if (!L || !group) return;

    group.clearLayers();
    shapeLayerRef.current = null;

    const latLngs = points.map((p) => [p.lat, p.lng] as [number, number]);

    if (points.length >= 3) {
      shapeLayerRef.current = L.polygon(latLngs, {
        color: "#d4f379",
        weight: 2.5,
        fillColor: "#d4f379",
        fillOpacity: 0.24,
      }).addTo(group);
    } else if (points.length === 2) {
      shapeLayerRef.current = L.polyline(latLngs, {
        color: "#d4f379",
        weight: 2.5,
        dashArray: "6 6",
      }).addTo(group);
    }

    points.forEach((pt, idx) => {
      const icon = L.divIcon({
        className: "cals-map-vertex-wrapper",
        html: `<div class="cals-map-vertex">${idx + 1}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker([pt.lat, pt.lng], {
        icon,
        draggable: true,
      }).addTo(group);

      marker.on("drag", (ev) => {
        const nextLatLng = (ev.target as LeafletNS.Marker).getLatLng();
        const draft = pointsRef.current.map((item, i) =>
          i === idx ? { lat: nextLatLng.lat, lng: nextLatLng.lng } : item
        );
        if (shapeLayerRef.current) {
          shapeLayerRef.current.setLatLngs(draft.map((p) => [p.lat, p.lng] as [number, number]));
        }
        setDragStats({
          sqWah: calculateGeodesicAreaSqWah(draft),
          perimeterM: calculatePerimeterMeters(draft),
        });
      });

      marker.on("dragend", (ev) => {
        const nextLatLng = (ev.target as LeafletNS.Marker).getLatLng();
        setDragStats(null);
        setPoints((prev) =>
          prev.map((item, i) =>
            i === idx ? { lat: nextLatLng.lat, lng: nextLatLng.lng } : item
          )
        );
      });
    });
  }, [points]);

  if (!isVisible) return null;

  const computedSqWah = dragStats?.sqWah ?? calculateGeodesicAreaSqWah(points);
  const computedPerimeterM = dragStats?.perimeterM ?? calculatePerimeterMeters(points);

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setStatusMessage(null);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=th&limit=5&q=${encodeURIComponent(q)}`
      );
      if (!res.ok) throw new Error("ค้นหาสถานที่ไม่ได้");
      const data = (await res.json()) as SearchHit[];
      if (!data.length) {
        setStatusMessage("ไม่พบพื้นที่ที่ค้นหา ลองระบุชื่อตำบล อำเภอ หรือจังหวัด");
      } else if (data.length === 1) {
        const hit = data[0];
        mapInstanceRef.current?.flyTo([Number(hit.lat), Number(hit.lon)], 16, { duration: 0.8 });
      } else {
        setSearchResults(data);
      }
    } catch {
      setStatusMessage("ค้นหาตำแหน่งไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ต");
    } finally {
      setSearching(false);
    }
  };

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatusMessage("อุปกรณ์นี้ไม่รองรับ GPS");
      return;
    }
    setLocating(true);
    setStatusMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        mapInstanceRef.current?.flyTo(
          [pos.coords.latitude, pos.coords.longitude],
          17,
          { duration: 0.8 }
        );
      },
      () => {
        setLocating(false);
        setStatusMessage("ไม่สามารถดึงพิกัด GPS ได้ กรุณาอนุญาตตำแหน่งในเบราว์เซอร์");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div
      className={`no-print fixed inset-x-0 top-[72px] bottom-0 z-[50] flex w-full flex-col overflow-hidden border-t border-[var(--border-strong)] bg-[var(--bg-card)] sm:top-[80px] lg:top-20 ${
        isClosing ? "animate-top-sheet-exit pointer-events-none" : "animate-top-sheet"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="วัดขนาดพื้นที่จากแผนที่"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-4xl items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              วัดขนาดพื้นที่จากแผนที่
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              แตะปักหมุดรอบมุมแปลง และลากจุดเพื่อปรับแนวให้ตรงขอบที่ดิน
            </p>
          </div>
          {!hasProvider && (
            <button
              type="button"
              onClick={onClose}
              className="btn-field btn-ghost h-9 w-9 min-h-0 shrink-0 p-0"
              aria-label="ปิดหน้าต่างแผนที่"
            >
              <X aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

        {/* Search & Map Controls */}
        <div className="space-y-2 border-b border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="input-shell min-h-[40px] flex-1 basis-[200px] !rounded-full px-1">
              <Search aria-hidden="true" strokeWidth={1.5} className="ml-2.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSearch();
                  }
                }}
                placeholder="ค้นหาตำบล อำเภอ จังหวัด..."
                className="precision-input !py-1.5 !px-2.5 text-sm"
                aria-label="ค้นหาตำแหน่งบนแผนที่"
              />
              <button
                type="button"
                onClick={() => void handleSearch()}
                disabled={searching}
                className="btn-field btn-secondary h-8 min-h-0 shrink-0 px-3 text-xs"
              >
                {searching ? "กำลังหา..." : "ค้นหา"}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setBaseLayer((prev) => (prev === "satellite" ? "street" : "satellite"))
                }
                className="btn-field btn-secondary h-10 min-h-0 px-3.5 text-xs"
              >
                {baseLayer === "satellite" ? (
                  <>
                    <Satellite aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
                    <span>ดาวเทียม</span>
                  </>
                ) : (
                  <>
                    <MapIcon aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
                    <span>แผนที่ถนน</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="btn-field btn-ghost h-10 w-10 min-h-0 shrink-0 p-0"
                aria-label="ตำแหน่งปัจจุบัน (GPS)"
                title="ย้ายไปยังตำแหน่ง GPS ปัจจุบัน"
              >
                <LocateFixed
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className={`h-4 w-4 ${locating ? "animate-pulse text-[var(--accent)]" : ""}`}
                />
              </button>
            </div>
          </div>

          {searchResults.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {searchResults.map((hit) => (
                <button
                  key={hit.place_id}
                  type="button"
                  onClick={() => {
                    mapInstanceRef.current?.flyTo([Number(hit.lat), Number(hit.lon)], 16, {
                      duration: 0.8,
                    });
                    setSearchResults([]);
                  }}
                  className="btn-field btn-ghost h-8 min-h-0 max-w-full px-3 text-xs"
                >
                  <span className="truncate">{hit.display_name}</span>
                </button>
              ))}
            </div>
          )}

          {statusMessage && (
            <p className="text-xs font-medium text-[var(--semantic-warning)]">{statusMessage}</p>
          )}
        </div>

        {/* Interactive Leaflet Map Canvas */}
        <div className="relative min-h-[280px] flex-1 bg-[#111612]">
          <div ref={mapContainerRef} className="cals-map-drawable h-full w-full" data-testid="map-measure-canvas" />

          {/* Top Floating Helper Pill */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[400] flex justify-center px-3">
            <div className="rounded-full border border-white/15 bg-[#0f1410]/85 px-3.5 py-1.5 text-[11px] font-medium text-[#f2f5f0] backdrop-blur-md">
              {points.length < 3
                ? `แตะบนแผนที่เพื่อปักหมุดมุมแปลง (${points.length}/3 จุดขึ้นไป)`
                : `ปักหมุดแล้ว ${points.length} จุด • ลากจุดเพื่อปรับแนว หรือแตะเพิ่มมุมได้`}
            </div>
          </div>

          {/* Right Circular Zoom Controls */}
          <div className="absolute right-3 top-14 z-[400] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => mapInstanceRef.current?.zoomIn()}
              className="btn-field btn-ghost h-10 w-10 min-h-0 p-0 shadow-md"
              aria-label="ซูมเข้า"
            >
              <Plus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => mapInstanceRef.current?.zoomOut()}
              className="btn-field btn-ghost h-10 w-10 min-h-0 p-0 shadow-md"
              aria-label="ซูมออก"
            >
              <Minus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bottom Telemetry & Action Bar */}
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 pt-3.5 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                ขนาดพื้นที่ที่วัดได้
              </div>
              <div className="font-display-num mt-0.5 text-xl font-semibold text-[var(--text-primary)]">
                {computedSqWah > 0 ? formatThaiArea(computedSqWah) : "ยังไม่ได้ระบุขอบเขต"}
              </div>
              <div className="font-mono-num mt-0.5 text-[11px] text-[var(--text-secondary)]">
                รวม {sqWahToRaiDecimal(computedSqWah).toLocaleString("th-TH")} ไร่ •{" "}
                {sqWahToSqMeters(computedSqWah).toLocaleString("th-TH")} ตร.ม. • เส้นรอบรูป{" "}
                {computedPerimeterM.toLocaleString("th-TH")} ม.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={points.length === 0}
                  onClick={() => setPoints((prev) => prev.slice(0, -1))}
                  className="btn-field btn-secondary h-10 w-10 min-h-0 p-0 disabled:opacity-40"
                  aria-label="ย้อนกลับ 1 จุด"
                  title="ลบหมุดล่าสุด 1 จุด"
                >
                  <Undo2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={points.length === 0}
                  onClick={() => setPoints([])}
                  className="btn-field btn-danger h-10 w-10 min-h-0 p-0 disabled:opacity-40"
                  aria-label="ล้างจุดทั้งหมด"
                  title="ล้างหมุดทั้งหมด"
                >
                  <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="btn-field btn-secondary px-4">
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={points.length < 3 || computedSqWah <= 0}
                  onClick={() => onApply({ areaSqWah: computedSqWah, points })}
                  className="btn-field btn-primary px-5 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  ใช้ขนาดพื้นที่นี้
                </button>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
