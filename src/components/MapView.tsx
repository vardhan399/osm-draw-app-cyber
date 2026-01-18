import React, { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet-draw";

import { useFeaturesStore } from "../store/featuresStore";
import { SHAPE_LIMITS } from "../config";
import type { StoredFeature } from "../types";
import * as geomUtils from "../utils/geometry";
import * as turf from "@turf/turf";
import type { Feature, Polygon, MultiPolygon } from "geojson";

/* -------------------- ID helper -------------------- */
const genId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "id-" + Math.random().toString(36).slice(2, 10);

/* -------------------- Helpers -------------------- */

function layerToFeature(layer: L.Layer): Feature {
  const gj = (layer as any).toGeoJSON() as Feature;

  if (layer instanceof L.Circle) {
    const point = gj.geometry as GeoJSON.Point;
    const [lng, lat] = point.coordinates;
    const radiusMeters = layer.getRadius();

    return turf.circle([lng, lat], radiusMeters / 1000, {
      steps: 64,
      units: "kilometers",
    }) as Feature;
  }

  return gj;
}

function getShapeType(layer: L.Layer): StoredFeature["type"] {
  if (layer instanceof L.Circle) return "Circle";
  if (layer instanceof L.Rectangle) return "Rectangle";
  if (layer instanceof L.Polygon) return "Polygon";
  if (layer instanceof L.Polyline) return "LineString";
  return "Polygon";
}

/* -------------------- Map View -------------------- */

export const MapView: React.FC = () => {
  return (
    <div className="map-container">
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <DrawHandler />
      </MapContainer>
    </div>
  );
};

/* -------------------- Draw Handler -------------------- */

const DrawHandler: React.FC = () => {
  const map = useMap();
  const addFeature = useFeaturesStore((s) => (s as any).addFeature);
  const removeFeature = useFeaturesStore((s) => (s as any).removeFeature);
  const features = useFeaturesStore((s) => (s as any).features);

  useEffect(() => {
    if (!map) return;

    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    const drawControl = new (L.Control as any).Draw({
      position: "topright", // ✅ CORRECT FIX
      edit: {
        featureGroup: drawnItems,
        edit: {
          selectedPathOptions: {
            color: "#ff0000",
            weight: 2,
          },
        },
        remove: {},
      },
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: true,
          shapeOptions: { color: "#0d6efd" },
        },
        rectangle: { shapeOptions: { color: "#198754" } },
        circle: { shapeOptions: { color: "#dc3545" } },
        polyline: { shapeOptions: { color: "#6f42c1" } },
        marker: false,
        circlemarker: false,
      },
    });

    map.addControl(drawControl);

    /* ---------- CREATE ---------- */
    map.on(L.Draw.Event.CREATED, (e: any) => {
      const layer: L.Layer = e.layer;
      const shapeType = getShapeType(layer);

      const count = features.filter(
        (f: StoredFeature) => f.type === shapeType
      ).length;

      const limit = (SHAPE_LIMITS as any)[shapeType] ?? Infinity;
      if (count >= limit) {
        alert(`Max ${shapeType} limit reached`);
        return;
      }

      const feature = layerToFeature(layer);

      const isPolygonal =
        feature.geometry.type === "Polygon" ||
        feature.geometry.type === "MultiPolygon";

      if (isPolygonal) {
        const existingPolys = features
          .filter((f: StoredFeature) =>
            ["Polygon", "MultiPolygon"].includes(f.geojson.geometry.type)
          )
          .map(
            (f: StoredFeature) =>
              f.geojson as Feature<Polygon | MultiPolygon>
          );

        const result = geomUtils.processNewPolygon(
          feature as Feature<Polygon | MultiPolygon>,
          existingPolys
        );

        if (!result.ok) {
          alert((result as any).message);
          return;
        }

        const stored: StoredFeature = {
          id: genId(),
          type:
            result.feature.geometry.type === "MultiPolygon"
              ? "MultiPolygon"
              : shapeType,
          geojson: result.feature,
          properties: {
            shape: shapeType,
            trimmed: result.trimmed,
          },
        };

        addFeature(stored);
        drawnItems.addLayer(L.geoJSON(result.feature));
        return;
      }

      if (feature.geometry.type === "LineString") {
        const stored: StoredFeature = {
          id: genId(),
          type: "LineString",
          geojson: feature,
          properties: { shape: "LineString" },
        };
        addFeature(stored);
        drawnItems.addLayer(layer);
      }
    });

    /* ---------- DELETE ---------- */
    map.on(L.Draw.Event.DELETED, (e: any) => {
      e.layers.eachLayer((layer: any) => {
        const gj = layer.toGeoJSON();
        const match = features.find(
          (f: StoredFeature) =>
            JSON.stringify(f.geojson.geometry) ===
            JSON.stringify(gj.geometry)
        );
        if (match) removeFeature(match.id);
      });
    });

    return () => {
      map.removeControl(drawControl);
      map.removeLayer(drawnItems);
    };
  }, [map, features, addFeature, removeFeature]);

  return null;
};
