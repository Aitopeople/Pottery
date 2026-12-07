import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/global.css";
import { OrderTablePage } from "@/pages/order-table";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OrderTablePage />
  </StrictMode>,
);
