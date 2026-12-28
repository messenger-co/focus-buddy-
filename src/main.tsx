// First of all: where the pages keep things while somebody looks round with made-up data.
import "./sample/ground";
import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/merriweather/700.css";
// Be Vietnam Pro: only the latin and vietnamese subsets. The vietnamese file
// already holds ă, đ, ĩ, ũ, ơ, ư, so the latin-ext file (one more download
// per weight) is not needed for Vietnamese text.
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "./styles.css";
import "./delight.css";
import "./study-themes.css";
import "./foundation/foundation.css";
import "./foundation/redesign.css";
import "./foundation/mobile-overhaul.css";
import "./foundation/editorial.css";
import "./foundation/motion-system.css";
import "./foundation/premium.css";
import Boundary from "./foundation/Boundary";
import { readAppearance } from "./foundation/appearance";
import { installCompat } from "./foundation/compat";
import { landingHash, takeFirstVisit } from "./foundation/firstVisit";
import { installed } from "./foundation/install";
import { applyMotion } from "./foundation/systemMotion";
import { sampleRole } from "./sample/role";
import App from "./App";
// Last, so the new kit and skin settle over the older sheets.
import "./ui/ui.css";
import "./ui/skin.css";

installCompat();

// Before the router reads the URL: opening the site at its home page always
// starts on the project introduction. Direct links to other pages stay put,
// and moving around inside the app never redirects.
takeFirstVisit();
// Not from the home screen of a phone, and not while somebody looks round with made-up data: both begin at the home page.
const landing = landingHash(window.location.hash, !sampleRole() && !installed());
if (landing) window.history.replaceState(null, "", landing);

// Pages load in parts, so a restored scroll position can land on the footer: a reload starts at the top.
history.scrollRestoration = "manual";

applyMotion(readAppearance().motion);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Boundary root>
        <App />
      </Boundary>
    </HashRouter>
  </React.StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      // Never take the worker script from the HTTP cache, and look for a new
      // version every time the page loads.
      .register(import.meta.env.BASE_URL + "offline.js", { updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch(() => {});
  });
}
