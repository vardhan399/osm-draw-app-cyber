import { MapView } from "./components/MapView";
import { Toolbar } from "./components/Toolbar";
import { ExportButton } from "./components/ExportButton";
import "./index.css";

export default function App() {
  return (
    <div className="app">
      <div className="sidebar">
        <Toolbar />
        <ExportButton />
      </div>
      <MapView />
    </div>
  );
}
