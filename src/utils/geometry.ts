import * as turf from "@turf/turf";
import type {
  Feature,
  Polygon,
  MultiPolygon,
  Geometry,
} from "geojson";

/* -------------------- Types -------------------- */

export type PolygonFeature = Feature<Polygon | MultiPolygon>;

export type ProcessResult =
  | { ok: true; feature: PolygonFeature; trimmed: boolean }
  | { ok: false; message: string };

/* -------------------- Utilities -------------------- */

export function polygonArea(feature: PolygonFeature): number {
  return turf.area(feature);
}

/**
 * Returns true if geometry A fully contains geometry B
 * Uses try/catch because Turf throws on invalid geometries
 */
export function fullyContains(
  a: Feature<Geometry>,
  b: Feature<Geometry>
): boolean {
  try {
    return turf.booleanContains(a as any, b as any);
  } catch {
    return false;
  }
}

/**
 * Union a list of polygonal features into one
 */
export function unionPolygons(
  features: PolygonFeature[]
): PolygonFeature | null {
  if (features.length === 0) return null;

  let acc: PolygonFeature = features[0];

  for (let i = 1; i < features.length; i++) {
    try {
      const result = turf.union(acc as any, features[i] as any);
      if (result) acc = result as PolygonFeature;
    } catch {
      // skip invalid unions safely
    }
  }

  return acc;
}

/* -------------------- Core Logic -------------------- */

/**
 * Enforces polygon non-overlap rules:
 * 1. Full containment (either direction) → BLOCK
 * 2. Partial overlap → AUTO-TRIM (difference)
 * 3. Fully overlapped → BLOCK
 */
export function processNewPolygon(
  newGeom: PolygonFeature,
  existingPolys: PolygonFeature[]
): ProcessResult {
  /* ---- Full containment check ---- */
  for (const ex of existingPolys) {
    if (fullyContains(newGeom, ex)) {
      return {
        ok: false,
        message: "New polygon fully encloses an existing polygon.",
      };
    }
    if (fullyContains(ex, newGeom)) {
      return {
        ok: false,
        message: "New polygon is fully inside an existing polygon.",
      };
    }
  }

  /* ---- Union existing polygons ---- */
  const existingUnion = unionPolygons(existingPolys);

  if (!existingUnion) {
    return { ok: true, feature: newGeom, trimmed: false };
  }

  /* ---- Intersection check ---- */
  const intersects = turf.intersect(
    newGeom as any,
    existingUnion as any
  );

  if (!intersects) {
    return { ok: true, feature: newGeom, trimmed: false };
  }

  /* ---- Trim overlap ---- */
  try {
    const diff = turf.difference(
      newGeom as any,
      existingUnion as any
    );

    if (!diff) {
      return {
        ok: false,
        message: "Polygon completely overlapped after trimming.",
      };
    }

    return {
      ok: true,
      feature: diff as PolygonFeature,
      trimmed: true,
    };
  } catch {
    return {
      ok: false,
      message: "Failed to trim polygon due to geometry error.",
    };
  }
}
