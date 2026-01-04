import React from "react";
import { createRoot } from "react-dom/client";

// Import the main component
// Make sure you pasted the previous large code block into "App.js"
import App from "./App";

const rootElement = document.getElementById("root");
const root = createRoot(rootElement);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
