import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { LocaleProvider } from "./i18n.tsx";
import "./styles.css";
import "./editor.css";

createRoot(document.getElementById("root")!).render(
  <LocaleProvider>
    <App />
  </LocaleProvider>,
);
