"use client";

// The interactive Mapbox GL map, split out of BakurianiMap so the ~480 KB
// (gzip) mapbox-gl bundle loads only when an interactive map is actually shown
// (see ./loadMapboxCanvas.ts). Phones show a static preview image until tapped.
import "mapbox-gl/dist/mapbox-gl.css";
import { useCallback, useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import type { Zone } from "@/lib/zones/types";
import { useMoney, type MoneyFormat } from "@/lib/currency/client";
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RANK,
  clusterPins,
} from "@/lib/maps/pin-cluster";
import {
  DOT_SIZE,
  layoutPins,
  pinRank,
  type PinBox,
} from "@/lib/maps/pin-layout";
import type { MapProperty, RouteDisplay } from "./BakurianiMap";

// ── Mapbox light basemap (closest built-in equivalent to the previous
// CartoDB Positron look). Attribution control is left at its Mapbox
// default (enabled) per Mapbox ToS — never suppress it. ──
const MAPBOX_STYLE = "mapbox://styles/mapbox/light-v11";

// ── A pin's price for the visitor's currency pick (C55), or null for a pin
// glyph. Per pin: a sale's through useMoney().sale (C54: its seller's
// currency, after a pick the other stored number; undiscounted, as pins
// always were), any other listing's in lari. ──
function pinPriceText(
  property: MapProperty,
  money: MoneyFormat,
): string | null {
  if (property.sale) return money.sale(property.sale)?.text ?? null;
  if (property.price == null) return null;
  return money.format(property.price, "GEL", `${property.price} ₾`);
}

// ── Price pill classes (the `.bk-pill` base class in globals.css handles
// the divIcon-style center-on-point positioning; only the stateful part
// changes here). ──
function pillBaseClasses(): string {
  return "bk-pill cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-[12px] font-bold leading-none shadow-[0px_2px_8px_rgba(0,0,0,0.12)] transition-all duration-150 hover:scale-110";
}
// A pin at the centre of the listing's zone (C67: its owner set none) looks like
// any other; only its hover card says the place is approximate. Whole class
// strings, so Tailwind sees them.
function pillStateClasses(isSelected: boolean, isVip?: boolean): string {
  return isSelected
    ? "scale-110 bg-[#1E293B] text-white shadow-[0px_4px_12px_rgba(0,0,0,0.3)]"
    : isVip
      ? "border-2 border-[#F59E0B] bg-white text-[#1E293B]"
      : "border border-[#E2E8F0] bg-white text-[#1E293B]";
}

// ── The dot a listing falls back to when no pill-sized spot is free near it
// (lib/maps/pin-layout.ts). The DOT_SIZE box is the tap target; this is the
// dot. ──
function dotClasses(isSelected: boolean, isVip?: boolean): string {
  const look = isSelected
    ? "scale-125 border-white bg-[#2563EB]"
    : isVip
      ? "border-white bg-[#F59E0B]"
      : "border-white bg-[#1E293B]";
  return `block size-3.5 rounded-full border-2 shadow-[0px_1px_4px_rgba(0,0,0,0.4)] transition-all duration-150 group-hover:scale-125 ${look}`;
}

// ── A count bubble: the listings lib/maps/pin-cluster.ts merged because they
// are too close together at this zoom. The box is the tap target (44px); the
// disc grows a little with the count. ──
const CLUSTER_SIZE = 44;

interface ClusterEntry {
  marker: mapboxgl.Marker;
  wrapperEl: HTMLDivElement;
  /** Moved off the true centre by layoutMarkers, like a pin's group. */
  groupEl: HTMLDivElement;
  buttonEl: HTMLButtonElement;
  discEl: HTMLSpanElement;
  /** [lng, lat] of the listings it stands for: where a tap zooms to. */
  points: [number, number][];
}

// A tap zooms until the bubble's listings stand apart. Listings on one point
// give an empty box and so always go to the ceiling, which is past
// CLUSTER_MAX_ZOOM, where every listing is its own marker again: a tap always
// makes progress.
function zoomIntoCluster(map: mapboxgl.Map, points: [number, number][]) {
  const bounds = new mapboxgl.LngLatBounds();
  points.forEach((point) => bounds.extend(point));
  const ceiling = CLUSTER_MAX_ZOOM + 1;
  const camera = map.cameraForBounds(bounds, { padding: 70, maxZoom: ceiling });
  const zoom = Math.min(
    ceiling,
    Math.max(camera?.zoom ?? ceiling, map.getZoom() + 1),
  );
  map.easeTo({ center: bounds.getCenter(), zoom, duration: 450 });
}

function createClusterEntry(map: mapboxgl.Map): ClusterEntry {
  const wrapperEl = document.createElement("div");
  wrapperEl.className = "bk-price-marker";
  wrapperEl.style.width = "0px";
  wrapperEl.style.height = "0px";
  wrapperEl.style.display = "none";

  const groupEl = document.createElement("div");
  groupEl.className = "absolute left-0 top-0";
  groupEl.style.transition = "translate 150ms";
  wrapperEl.appendChild(groupEl);

  const buttonEl = document.createElement("button");
  buttonEl.type = "button";
  buttonEl.className = "bk-pill group flex cursor-pointer items-center justify-center";
  buttonEl.style.width = `${CLUSTER_SIZE}px`;
  buttonEl.style.height = `${CLUSTER_SIZE}px`;
  const discEl = document.createElement("span");
  discEl.className =
    "flex items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-[13px] font-black leading-none text-white shadow-[0px_2px_8px_rgba(0,0,0,0.3)] transition-transform duration-150 group-hover:scale-110";
  buttonEl.appendChild(discEl);
  groupEl.appendChild(buttonEl);

  const entry: ClusterEntry = {
    marker: new mapboxgl.Marker({ element: wrapperEl, anchor: "center" })
      .setLngLat([0, 0])
      .addTo(map),
    wrapperEl,
    groupEl,
    buttonEl,
    discEl,
    points: [],
  };
  buttonEl.addEventListener("click", (e) => {
    e.stopPropagation();
    zoomIntoCluster(map, entry.points);
  });
  return entry;
}

// ── Pin glyph (lucide MapPin) for a marker with no price. ──
function pinGlyph(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS(ns, "path");
  path.setAttribute(
    "d",
    "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",
  );
  const dot = document.createElementNS(ns, "circle");
  dot.setAttribute("cx", "12");
  dot.setAttribute("cy", "10");
  dot.setAttribute("r", "3");
  svg.append(path, dot);
  return svg;
}

// ── Hover preview card (non-interactive; click the pill to navigate).
// Built with the DOM API (not innerHTML) so property.title is never
// interpreted as markup. Returns the price line too, so a currency pick can
// re-text it in place. ──
function buildCardElement(
  property: MapProperty,
  priceText: string | null,
  approximateLabel: string,
): { card: HTMLDivElement; priceEl: HTMLParagraphElement | null } {
  const card = document.createElement("div");
  card.className =
    "pointer-events-none absolute left-0 -translate-x-1/2 opacity-0 invisible transition-opacity duration-150";
  card.style.bottom = "22px";

  const inner = document.createElement("div");
  inner.className =
    "w-[180px] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0px_8px_24px_rgba(0,0,0,0.15)]";

  if (property.photo) {
    const photo = document.createElement("div");
    photo.className = "h-[80px] w-full bg-cover bg-center";
    photo.style.backgroundImage = `url(${JSON.stringify(property.photo)})`;
    inner.appendChild(photo);
  }

  const body = document.createElement("div");
  body.className = "px-2.5 py-2";

  const title = document.createElement("p");
  title.className =
    "line-clamp-2 text-[11px] font-bold leading-tight text-[#1E293B]";
  title.textContent = property.title;

  body.appendChild(title);
  let priceEl: HTMLParagraphElement | null = null;
  if (priceText != null) {
    priceEl = document.createElement("p");
    priceEl.className = "mt-0.5 text-[12px] font-black text-[#2563EB]";
    priceEl.textContent = priceText;
    body.appendChild(priceEl);
  }
  if (property.approximate) {
    const approximate = document.createElement("p");
    approximate.className = "mt-0.5 text-[10px] font-medium text-[#64748B]";
    approximate.textContent = approximateLabel;
    body.appendChild(approximate);
  }
  inner.appendChild(body);
  card.appendChild(inner);
  return { card, priceEl };
}

interface MarkerEntry {
  marker: mapboxgl.Marker;
  wrapperEl: HTMLDivElement;
  /** Holds the pill, dot and hover card; moved as one by layoutMarkers. */
  groupEl: HTMLDivElement;
  pillEl: HTMLDivElement;
  dotEl: HTMLDivElement;
  dotCircleEl: HTMLSpanElement;
  cardEl: HTMLDivElement;
  isVip?: boolean;
  /** Placement order (pinRank): SUPER VIP, VIP, the rest; approximate pins last in a tier. */
  rank: number;
  /** The pill's size, last measured (an estimate until it first is). */
  w: number;
  h: number;
  // A priced pin (none for a pin glyph): its listing, which pinPriceText
  // prints again, and the hover card's price line, so a currency pick (C55)
  // re-texts the pill and that line without rebuilding the marker.
  price?: {
    property: MapProperty;
    cardPriceEl: HTMLParagraphElement | null;
  };
}

export interface MapboxMapViewProps {
  initialCenter: [number, number];
  initialZoom: number;
  hasProperties: boolean;
  properties?: MapProperty[];
  /** The hover card's line for an approximate pin (BakurianiMap.approximateLocation). */
  approximateLabel: string;
  /** A bubble's accessible name for the number of listings it stands for. */
  clusterLabel: (count: number) => string;
  zones: Zone[];
  selectedId: string | null;
  setSelectedId: React.Dispatch<React.SetStateAction<string | null>>;
  onPropertyClick?: (id: string) => void;
  onZoneClick?: (zone: string) => void;
  fitBoundsEnabled: boolean;
  boundsKey: string;
  singleZoom: number;
  onMapError?: () => void;
  route?: RouteDisplay | null;
}

const ROUTE_SOURCE_ID = "mb-route";
const ROUTE_LAYER_ID = "mb-route-line";

// ── Imperative Mapbox GL canvas. Mirrors the previous react-leaflet tree:
// price-pill / zone-pin markers, hover cards, click-to-select, fit-bounds,
// and a mount-time resize() (Mapbox does not auto-detect a container that
// becomes visible/resized after being hidden, e.g. inside a just-opened
// modal). ──
export default function MapboxMapView({
  initialCenter,
  initialZoom,
  hasProperties,
  properties,
  approximateLabel,
  clusterLabel,
  zones,
  selectedId,
  setSelectedId,
  onPropertyClick,
  onZoneClick,
  fitBoundsEnabled,
  boundsKey,
  singleZoom,
  onMapError,
  route,
}: MapboxMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  // The count bubbles, made as layoutMarkers needs them and reused: one per
  // group of merged pins at this zoom, the rest hidden.
  const clusterMarkersRef = useRef<ClusterEntry[]>([]);
  const clusterLabelRef = useRef(clusterLabel);
  clusterLabelRef.current = clusterLabel;
  const zoneMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const routeMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  // Kept fresh every render (not an effect dependency) so the marker-rebuild
  // effect below doesn't need onPropertyClick/onZoneClick in its deps — every
  // call site passes a fresh inline arrow function each render, which would
  // otherwise tear down and rebuild every marker on unrelated re-renders.
  const onPropertyClickRef = useRef(onPropertyClick);
  onPropertyClickRef.current = onPropertyClick;
  const onZoneClickRef = useRef(onZoneClick);
  onZoneClickRef.current = onZoneClick;
  // The visitor's currency pick (C55), kept fresh the same way: the rebuild
  // effect prints it on new markers without depending on it, and the effect
  // after it re-texts existing ones when the pick or the rate changes.
  const money = useMoney();
  const moneyRef = useRef(money);
  moneyRef.current = money;

  // Decides what is drawn where. Below CLUSTER_MAX_ZOOM pins too close together
  // become one count bubble each (lib/maps/pin-cluster.ts; VIP pins and the
  // selected one never join one); every other pin is spread so none hides
  // another, and none is cut off by the map's edge (lib/maps/pin-layout.ts),
  // the bubbles taking part like pills. The result depends on the zoom and the
  // edges on the pan, so it runs after the markers are rebuilt or re-texted,
  // when the selection changes, while the zoom changes and when a move or
  // resize ends - not on every frame of a drag.
  const layoutMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const ids = [...markersRef.current.keys()];
    const entries = [...markersRef.current.values()];
    const projected = entries.map((entry) => {
      // A pill shown as a dot (or a pin inside a bubble) is display:none (0
      // wide): keep its last size.
      if (entry.pillEl.offsetWidth > 0) {
        entry.w = entry.pillEl.offsetWidth;
        entry.h = entry.pillEl.offsetHeight;
      }
      return map.project(entry.marker.getLngLat());
    });

    const selected = selectedIdRef.current;
    const groups =
      map.getZoom() < CLUSTER_MAX_ZOOM
        ? clusterPins(
            entries.map((entry, i) => ({
              x: projected[i].x,
              y: projected[i].y,
              rank: entry.rank,
              solo: entry.isVip || ids[i] === selected,
            })),
          )
        : entries.map((_, i) => [i]);
    const singles = groups.filter((group) => group.length === 1).map((g) => g[0]);
    const bubbles = groups.filter((group) => group.length > 1);
    // A bubble stands at the middle of its listings' true points.
    const centres = bubbles.map((group) => {
      const points = group.map((i) => entries[i].marker.getLngLat());
      return new mapboxgl.LngLat(
        points.reduce((sum, p) => sum + p.lng, 0) / points.length,
        points.reduce((sum, p) => sum + p.lat, 0) / points.length,
      );
    });

    const boxes: PinBox[] = [
      ...singles.map((i) => ({
        x: projected[i].x,
        y: projected[i].y,
        w: entries[i].w,
        h: entries[i].h,
        rank: entries[i].rank,
      })),
      ...centres.map((centre) => {
        const point = map.project(centre);
        return {
          x: point.x,
          y: point.y,
          w: CLUSTER_SIZE,
          h: CLUSTER_SIZE,
          rank: CLUSTER_RANK,
        };
      }),
    ];
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const placed = layoutPins(boxes, { width, height });

    const merged = new Set(bubbles.flat());
    entries.forEach(({ wrapperEl }, i) => {
      wrapperEl.style.display = merged.has(i) ? "none" : "";
    });
    singles.forEach((entryIndex, k) => {
      const { dx, dy, dot } = placed[k];
      const { groupEl, pillEl, dotEl, cardEl } = entries[entryIndex];
      groupEl.style.translate = dx || dy ? `${dx}px ${dy}px` : "";
      pillEl.style.display = dot ? "none" : "flex";
      dotEl.style.display = dot ? "flex" : "none";
      cardEl.style.bottom = dot ? `${DOT_SIZE / 2 + 6}px` : "22px";
    });

    const pool = clusterMarkersRef.current;
    bubbles.forEach((group, k) => {
      const bubble = (pool[k] ??= createClusterEntry(map));
      // Placed like a pill, whatever pin-layout says: it only returns a dot
      // for a box that found no free spot, and a bubble is never left off.
      const { dx, dy } = placed[singles.length + k];
      bubble.points = group.map((i) => {
        const { lng, lat } = entries[i].marker.getLngLat();
        return [lng, lat];
      });
      bubble.marker.setLngLat(centres[k]);
      bubble.groupEl.style.translate = dx || dy ? `${dx}px ${dy}px` : "";
      const size = group.length < 10 ? 34 : group.length < 100 ? 38 : 42;
      bubble.discEl.style.width = `${size}px`;
      bubble.discEl.style.height = `${size}px`;
      bubble.discEl.textContent = String(group.length);
      bubble.buttonEl.setAttribute(
        "aria-label",
        clusterLabelRef.current(group.length),
      );
      bubble.wrapperEl.style.display = "";
    });
    for (let k = bubbles.length; k < pool.length; k++) {
      pool[k].wrapperEl.style.display = "none";
    }
  }, []);

  // Create the map once per mount; remove it (and every marker) on unmount
  // so navigation / modal close never leaks map instances.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";
    if (!token) {
      // Mapbox GL throws synchronously from `new Map()` with no token, which
      // would crash the whole page via the nearest error boundary since this
      // runs inside an effect. Bail out, but tell the parent so it can show a
      // visible fallback instead of leaving the container blank.
      onMapError?.();
      return;
    }
    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container,
      style: MAPBOX_STYLE,
      center: [initialCenter[1], initialCenter[0]],
      zoom: initialZoom,
    });
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    map.on("error", () => onMapError?.());
    map.on("click", () => setSelectedId(null));
    // Re-spread while a zoom is still in flight too (fitBounds can fly through
    // several zoom levels over seconds), once per frame - but never spending
    // more than ~10% of the time on it, however many pins there are; `moveend`
    // settles the final layout.
    let layoutFrame = 0;
    let lastLayoutAt = 0;
    let lastLayoutCost = 0;
    map.on("zoom", () => {
      if (layoutFrame) return;
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = 0;
        const start = performance.now();
        if (start - lastLayoutAt < lastLayoutCost * 10) return;
        layoutMarkers();
        lastLayoutAt = performance.now();
        lastLayoutCost = lastLayoutAt - start;
      });
    });
    map.on("moveend", layoutMarkers);
    map.on("resize", layoutMarkers);
    mapRef.current = map;

    map.resize();
    const resizeTimer = window.setTimeout(() => map.resize(), 200);

    return () => {
      // Markers are removed by the marker-sync effect's own cleanup, which
      // also runs on unmount — map.remove() alone is enough here.
      window.clearTimeout(resizeTimer);
      cancelAnimationFrame(layoutFrame);
      map.remove();
      mapRef.current = null;
    };
    // Intentionally created once per mount — matches the prior MapContainer
    // (react-leaflet also only initializes on mount); later center/zoom
    // moves are handled by the fit-bounds effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild markers whenever the underlying list (or its rendering inputs)
  // changes. Selection highlighting itself is handled by the effect below
  // so a click doesn't tear down and recreate every marker.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const zoneMarkers = zoneMarkersRef.current;

    markers.forEach(({ marker }) => marker.remove());
    markers.clear();
    clusterMarkersRef.current.forEach(({ marker }) => marker.remove());
    clusterMarkersRef.current = [];
    zoneMarkers.forEach((marker) => marker.remove());
    zoneMarkersRef.current = [];

    if (hasProperties && properties) {
      properties.forEach((property) => {
        const isVip = property.isSuperVip || property.isVip;
        const isSelected = selectedIdRef.current === property.id;
        const priceText = pinPriceText(property, moneyRef.current);

        const wrapper = document.createElement("div");
        wrapper.className = "bk-price-marker";
        wrapper.style.width = "0px";
        wrapper.style.height = "0px";
        wrapper.style.zIndex = isSelected ? "1000" : "0";

        // The wrapper sits on the true point; layoutMarkers slides this group
        // (pill, dot and hover card together) off it when markers would overlap.
        const group = document.createElement("div");
        group.className = "absolute left-0 top-0";
        group.style.transition = "translate 150ms";
        wrapper.appendChild(group);

        const pill = document.createElement("div");
        pill.className = `${pillBaseClasses()} ${pillStateClasses(isSelected, isVip)}`;
        pill.style.minHeight = "32px";
        pill.style.minWidth = priceText != null ? "48px" : "32px";
        pill.style.display = "flex";
        pill.style.alignItems = "center";
        pill.style.justifyContent = "center";
        if (priceText != null) {
          pill.textContent = priceText;
        } else {
          pill.appendChild(pinGlyph());
        }
        group.appendChild(pill);

        const dot = document.createElement("div");
        dot.className = "bk-pill group cursor-pointer";
        dot.style.width = `${DOT_SIZE}px`;
        dot.style.height = `${DOT_SIZE}px`;
        dot.style.display = "none";
        dot.style.alignItems = "center";
        dot.style.justifyContent = "center";
        const dotCircle = document.createElement("span");
        dotCircle.className = dotClasses(isSelected, isVip);
        dot.appendChild(dotCircle);
        group.appendChild(dot);

        const { card, priceEl } = buildCardElement(
          property,
          priceText,
          approximateLabel,
        );
        group.appendChild(card);

        for (const el of [pill, dot]) {
          el.addEventListener("mouseenter", () => {
            if (selectedIdRef.current === property.id) return;
            card.style.opacity = "1";
            card.style.visibility = "visible";
            // Every marker is its own stacking context (Mapbox transforms it),
            // so the card rises only with its wrapper: above every other pin,
            // the selected one (1000) included.
            wrapper.style.zIndex = "1001";
          });
          el.addEventListener("mouseleave", () => {
            card.style.opacity = "0";
            card.style.visibility = "hidden";
            wrapper.style.zIndex =
              selectedIdRef.current === property.id ? "1000" : "0";
          });
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            setSelectedId((prev) =>
              prev === property.id ? null : property.id,
            );
            onPropertyClickRef.current?.(property.id);
          });
        }

        const marker = new mapboxgl.Marker({
          element: wrapper,
          anchor: "center",
        })
          .setLngLat([property.lng, property.lat])
          .addTo(map);

        markers.set(property.id, {
          marker,
          wrapperEl: wrapper,
          groupEl: group,
          pillEl: pill,
          dotEl: dot,
          dotCircleEl: dotCircle,
          cardEl: card,
          isVip,
          rank: pinRank(property),
          // Until layoutMarkers measures it (a container that is not laid out
          // yet measures 0): px-3 + border around ~7.5px per character.
          w: priceText != null ? Math.max(48, 26 + priceText.length * 7.5) : 42,
          h: 32,
          price:
            priceText != null ? { property, cardPriceEl: priceEl } : undefined,
        });
      });
      layoutMarkers();
    } else {
      zones.forEach((zone) => {
        const wrapper = document.createElement("div");
        wrapper.className = "bk-zone-pin";
        wrapper.style.width = "0px";
        wrapper.style.height = "0px";

        const inner = document.createElement("div");
        inner.className = "bk-zone-pin-inner";
        inner.innerHTML =
          '<svg width="30" height="38" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#2563EB" stroke="#ffffff" stroke-width="2"/></svg>';
        wrapper.appendChild(inner);

        const label = document.createElement("div");
        label.className =
          "pointer-events-none absolute left-0 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#0000001A] bg-white px-2 py-1 text-[12px] font-medium text-[#1F2937] opacity-0 invisible shadow-[0px_2px_6px_rgba(0,0,0,0.15)] transition-opacity duration-150";
        label.style.bottom = "34px";
        label.textContent = zone.name_ka;
        wrapper.appendChild(label);

        wrapper.addEventListener("mouseenter", () => {
          label.style.opacity = "1";
          label.style.visibility = "visible";
        });
        wrapper.addEventListener("mouseleave", () => {
          label.style.opacity = "0";
          label.style.visibility = "hidden";
        });
        wrapper.addEventListener("click", (e) => {
          e.stopPropagation();
          onZoneClickRef.current?.(zone.name_ka);
        });

        const marker = new mapboxgl.Marker({
          element: wrapper,
          anchor: "center",
        })
          .setLngLat([zone.lng, zone.lat])
          .addTo(map);

        zoneMarkers.push(marker);
      });
    }

    return () => {
      markers.forEach(({ marker }) => marker.remove());
      markers.clear();
      clusterMarkersRef.current.forEach(({ marker }) => marker.remove());
      clusterMarkersRef.current = [];
      zoneMarkers.forEach((marker) => marker.remove());
      zoneMarkersRef.current = [];
    };
  }, [
    hasProperties,
    properties,
    approximateLabel,
    zones,
    setSelectedId,
    layoutMarkers,
  ]);

  // Re-text the priced pills and their hover-card lines on a currency pick
  // (or once the day's rate arrives) without rebuilding the markers. A pin
  // glyph has no price entry, so its SVG is never overwritten.
  useEffect(() => {
    markersRef.current.forEach(({ pillEl, price }) => {
      if (!price) return;
      const text = pinPriceText(price.property, money);
      if (text == null) return;
      pillEl.textContent = text;
      if (price.cardPriceEl) price.cardPriceEl.textContent = text;
    });
    // A new price text changes the pill's width.
    layoutMarkers();
  }, [money, layoutMarkers]);

  // Sync selection highlighting onto existing marker DOM nodes without
  // rebuilding them.
  useEffect(() => {
    selectedIdRef.current = selectedId;
    markersRef.current.forEach(
      ({ pillEl, dotCircleEl, wrapperEl, cardEl, isVip }, id) => {
        const isSelected = id === selectedId;
        pillEl.className = `${pillBaseClasses()} ${pillStateClasses(isSelected, isVip)}`;
        dotCircleEl.className = dotClasses(isSelected, isVip);
        // A pin whose hover card is open stays on top (see its mouseenter).
        wrapperEl.style.zIndex = isSelected
          ? "1000"
          : cardEl.style.visibility === "visible"
            ? "1001"
            : "0";
        if (isSelected) {
          cardEl.style.opacity = "0";
          cardEl.style.visibility = "hidden";
        }
      },
    );
    // The selected pin never sits inside a bubble: lay out again, so it steps
    // out of one (and the pin just deselected may merge back).
    layoutMarkers();
  }, [selectedId, layoutMarkers]);

  // Fit all property pins into view so none are cut off (skipped when an
  // explicit `center` prop pins the view to a single location).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasProperties || !fitBoundsEnabled) return;
    const points = properties ?? [];
    if (points.length === 0) return;
    if (points.length === 1) {
      map.jumpTo({ center: [points[0].lng, points[0].lat], zoom: singleZoom });
      return;
    }
    const bounds = new mapboxgl.LngLatBounds();
    points.forEach((p) => bounds.extend([p.lng, p.lat]));
    map.fitBounds(bounds, { padding: 40, maxZoom: 15 });
    // boundsKey changes only when the set of coordinates changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, fitBoundsEnabled, hasProperties]);

  // Draws (or clears) the road card's route line + a marker at its origin,
  // and fits both endpoints into view. Declared after the map-creation effect
  // above so mapRef.current is already set by the time this runs on mount.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyRoute = () => {
      // The map-creation effect's cleanup (declared above this one) may have
      // already called map.remove() and cleared mapRef by the time a queued
      // "load" callback fires, or by the time this effect re-runs for a new
      // `route` after that - touching a removed map's style throws inside
      // Mapbox GL internals.
      if (!mapRef.current) return;
      if (map.getLayer(ROUTE_LAYER_ID)) map.removeLayer(ROUTE_LAYER_ID);
      if (map.getSource(ROUTE_SOURCE_ID)) map.removeSource(ROUTE_SOURCE_ID);
      routeMarkerRef.current?.remove();
      routeMarkerRef.current = null;

      if (!route) return;

      map.addSource(ROUTE_SOURCE_ID, {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: route.geojson },
      });
      map.addLayer({
        id: ROUTE_LAYER_ID,
        type: "line",
        source: ROUTE_SOURCE_ID,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#2563EB", "line-width": 4 },
      });

      const originEl = document.createElement("div");
      originEl.className =
        "size-4 rounded-full border-2 border-white bg-[#2563EB] shadow-[0_0_0_3px_rgba(37,99,235,0.35)]";
      routeMarkerRef.current = new mapboxgl.Marker({
        element: originEl,
        anchor: "center",
      })
        .setLngLat([route.origin.lng, route.origin.lat])
        .addTo(map);

      const bounds = new mapboxgl.LngLatBounds();
      bounds.extend([route.origin.lng, route.origin.lat]);
      bounds.extend([route.destination.lng, route.destination.lat]);
      map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
    };

    if (map.isStyleLoaded()) {
      applyRoute();
    } else {
      map.once("load", applyRoute);
    }

    return () => {
      map.off("load", applyRoute);
      // Same reasoning as inside applyRoute: on unmount, the map-creation
      // effect's own cleanup may run first and already remove the map.
      if (!mapRef.current) return;
      if (map.getLayer(ROUTE_LAYER_ID)) map.removeLayer(ROUTE_LAYER_ID);
      if (map.getSource(ROUTE_SOURCE_ID)) map.removeSource(ROUTE_SOURCE_ID);
      routeMarkerRef.current?.remove();
      routeMarkerRef.current = null;
    };
  }, [route]);

  return <div ref={containerRef} style={{ height: "100%", width: "100%" }} />;
}
