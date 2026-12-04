import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/merriweather/700.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/600-italic.css";
import "./styles.css";
import "./delight.css";
import "./study-themes.css";
import "./foundation/foundation.css";
import "./foundation/redesign.css";
import "./foundation/mobile-overhaul.css";
import "./foundation/editorial.css";
import "./foundation/motion-system.css";
import Boundary from "./foundation/Boundary";
import { installCompat } from "./foundation/compat";
import { landingHash, takeFirstVisit } from "./foundation/firstVisit";
import App from "./App";

installCompat();

// Before the router reads the URL: a first-time visitor to the home page
// starts on the project introduction.
const landing = landingHash(window.location.hash, takeFirstVisit());
if (landing) window.history.replaceState(null, "", landing);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Boundary>
        <App />
      </Boundary>
    </HashRouter>
  </React.StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "offline.js")
      .catch(() => {});
  });
}
