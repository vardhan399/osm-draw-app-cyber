import React from "react";
import { useFeaturesStore } from "../store/featuresStore";
import { SHAPE_LIMITS } from "../config";

export const Toolbar: React.FC = () => {
  const features = useFeaturesStore((s) => s.features);
  const clear = useFeaturesStore((s) => s.clear);

  const counts = features.reduce<Record<string, number>>((acc, f) => {
    acc[f.type] = (acc[f.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="sidebar">
      <h3>Drawing tools (use the map control)</h3>
      <p>
        Use the draw control on the <b>top-right</b> of the map to draw shapes:
        Polygon, Rectangle, Circle, LineString.
      </p>

      <h4>Counts</h4>
      <ul>
        {Object.entries(SHAPE_LIMITS).map(([name, limit]) => (
          <li key={name}>
            <strong>{name}</strong>: {counts[name] ?? 0} / {limit}
          </li>
        ))}
      </ul>

      <button
        onClick={() => {
          if (confirm("Clear all stored features?")) {
            clear();
            alert("Store cleared. Refresh to remove map layers.");
          }
        }}
      >
        Clear all (store)
      </button>

      <p style={{ marginTop: 12 }}>
        <strong>Notes:</strong>
        <br />• Polygonal shapes are auto-trimmed on partial overlap
        <br />• Full containment is blocked
      </p>
    </div>
  );
};
