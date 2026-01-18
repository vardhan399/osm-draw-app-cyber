import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
export const SHAPE_LIMITS = {
  Polygon: 10,
  MultiPolygon: 10,
  Circle: 5,
  Rectangle: 5,
  LineString: 20
};
