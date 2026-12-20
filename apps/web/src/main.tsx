import "./compat.js";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { initGA } from "./lib/analytics.js";
import "./styles.css";
initGA();
createRoot(document.getElementById("root")!).render(<App />);
