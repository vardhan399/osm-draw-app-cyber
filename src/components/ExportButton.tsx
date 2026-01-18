// See previous message – full ExportButton implementation
import React from "react";
import { useFeaturesStore } from "../store/featuresStore";
import type { FeatureCollection } from "geojson";

export const ExportButton: React.FC = () => {
  const features = useFeaturesStore((s) => s.features);

  const exportGeoJSON = () => {
    const fc: FeatureCollection = {
      type: "FeatureCollection",
      features: features.map((f) => ({
        ...f.geojson,
        properties: { ...(f.geojson.properties || {}), ...f.properties }
      }))
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "drawn-features.geojson";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ marginTop: 16 }}>
      <button onClick={exportGeoJSON}>Export GeoJSON</button>
    </div>
  );
};
