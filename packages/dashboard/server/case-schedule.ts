/** Minimum independent observations before a check is complete. No new viewport is launched here. */
const responsive = new Set([
  "aspect-ratio.review-proportions", "badge.review-label", "box.review-insets", "bubble.review-alignment",
  "button.controls", "card.frame", "card.rows", "center.review-alignment", "chart.review-series",
  "code-block.review-code", "container.review-width", "data-table.columns", "description-list.review-terms",
  "flex.review-distribution", "grid.review-tracks", "item.review-parts", "overflow.review-excess",
  "page-shell.resize", "popover.review-anchor", "sidebar.review-navigation", "simple-grid.review-columns",
  "stack.wrapping", "table.review-structure", "typography.review-text", "wrap.review-lines",
]);

export function expectedLabels(caseId: string, check?: { conditions?: string[] }): string[] {
  if (check?.conditions?.length) return check.conditions;
  // Legacy contracts did not declare input conditions.
  if (caseId === "dialog.layout") return ["browserZoom:2"];
  if (caseId.endsWith(".reduced")) return ["motion:reduce"];
  if (caseId === "card.action-owner") return ["baseline", "colorScheme:dark"];
  if (responsive.has(caseId) || caseId.endsWith(".review-motion") || caseId.endsWith(".review-layer"))
    return ["baseline", "viewport:360 input:touch"];
  return ["baseline"];
}
