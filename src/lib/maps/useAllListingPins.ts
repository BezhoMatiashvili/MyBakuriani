"use client";

import { useEffect, useMemo, useState } from "react";
import type { MapProperty } from "@/components/maps/BakurianiMap";
import { listingMapPoint, type Zone } from "@/lib/zones/types";
import {
  MAP_LISTINGS_PATH,
  mapListingPins,
  type MapListing,
} from "@/lib/maps/map-listings";

// One read per minute and page session, shared by the rent and the sale map.
const FRESH_MS = 60_000;
let cache: { at: number; rows: Promise<MapListing[] | null> } | null = null;

function loadMapListings(): Promise<MapListing[] | null> {
  if (cache && Date.now() - cache.at < FRESH_MS) return cache.rows;
  const rows = fetch(MAP_LISTINGS_PATH, { signal: AbortSignal.timeout(10_000) })
    .then((response) => (response.ok ? response.json() : null))
    .then((payload) =>
      Array.isArray(payload?.listings)
        ? (payload.listings as MapListing[])
        : null,
    )
    .catch(() => null);
  const mine = { at: Date.now(), rows };
  cache = mine;
  // A failed read is not remembered for a minute: the next open asks again.
  void rows.then((result) => {
    if (!result && cache === mine) cache = null;
  });
  return rows;
}

/**
 * The pins of EVERY listing of one mode (C67), read once `enabled` (the map was
 * opened); until they arrive, or if they cannot be read, `fallback` (the rows
 * the page itself carries). Each listing sits at its own pin or, without one, at
 * the centre of its zone.
 */
export function useAllListingPins(
  mode: "rent" | "sale",
  zones: Zone[],
  fallback: MapProperty[],
  enabled: boolean,
): MapProperty[] {
  const [listings, setListings] = useState<MapListing[] | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void loadMapListings().then((rows) => {
      if (active && rows) setListings(rows);
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return useMemo(
    () =>
      listings
        ? mapListingPins(listings, mode, (row) => listingMapPoint(zones, row))
        : fallback,
    [listings, mode, zones, fallback],
  );
}
