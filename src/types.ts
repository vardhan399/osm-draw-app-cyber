import type { Feature } from "geojson";
export type ShapeType = "Polygon"|"MultiPolygon"|"LineString"|"Circle"|"Rectangle";
export interface StoredFeature {
  id: string;
  type: ShapeType;
  geojson: Feature;
  properties?: Record<string, any>;
}
