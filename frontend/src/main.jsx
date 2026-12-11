import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
// Leaflet's own stylesheet (map tiles, markers, zoom buttons, popups).
// It must be imported here in JavaScript, not inside index.css.
import "leaflet/dist/leaflet.css";
import "./index.css";

// Entry point: mounts React into <div id="root"> in index.html.
// BrowserRouter turns on URL-based navigation for the whole app.
// App owns the authentication provider.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);