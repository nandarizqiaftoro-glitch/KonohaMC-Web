import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { fetchAndApplyBranding } from "./lib/branding";
import { fetchAndApplySeo } from "./lib/seo";

fetchAndApplyBranding();
fetchAndApplySeo();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);