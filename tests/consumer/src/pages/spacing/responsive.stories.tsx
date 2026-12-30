import { Journal } from "./journal";
import { Prints } from "./prints";
import { Sales } from "./sales";
import "./pages.css";

export default { title: "Pages/Responsive layouts" };
export const TravelJournal = { tags: ["reflow"], render: () => <Journal/> };
export const PrintStore = { tags: ["reflow"], render: () => <Prints/> };
export const SalesOverview = { tags: ["reflow"], render: () => <Sales/> };
