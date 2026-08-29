import type { GraphDocument } from "@embergraph/core";
import { clientScript } from "./client.js";
import { computeLayout, LAYOUT_SIZE } from "./layout.js";
import { clientStyle } from "./style.js";

export interface RenderOptions {
  title?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function renderGraph(graph: GraphDocument, options: RenderOptions = {}): string {
  const title = options.title ?? "Ember Graph";
  const positions = computeLayout(graph);

  const edgeMarkup = graph.edges
    .map((edge) => {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) return "";
      const opacity = Math.max(0.15, edge.score ?? (edge.state === "verified" ? 1 : 0.4));
      const stroke = edge.state === "verified" ? "var(--eg-verified)" : "var(--eg-inferred)";
      const dash = edge.state === "verified" ? "" : ' stroke-dasharray="4 3"';
      return `<line class="eg-edge" data-id="${escapeHtml(edge.id)}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${stroke}" stroke-width="1.5" opacity="${opacity}"${dash}></line>`;
    })
    .join("\n");

  const nodeMarkup = graph.people
    .map((person) => {
      const pos = positions.get(person.id);
      if (!pos) return "";
      const isHub = pos.ring === 0;
      return `<div class="eg-node${isHub ? " eg-node--hub" : ""}" data-id="${escapeHtml(person.id)}" style="left:${pos.x}px;top:${pos.y}px">
  <div class="eg-node-dot">${escapeHtml(initials(person.name))}</div>
  <div class="eg-node-label">${escapeHtml(person.name)}</div>
</div>`;
    })
    .join("\n");

  const dataJson = JSON.stringify({
    people: graph.people,
    edges: graph.edges,
    warmPaths: graph.warmPaths,
  }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>${clientStyle()}</style>
</head>
<body>
<div id="eg-app">
  <div id="eg-header">
    <div id="eg-title">${escapeHtml(title)} <span>&middot; warm-path graph</span></div>
    <input id="eg-search" type="search" placeholder="Find a person..." />
  </div>
  <div id="eg-canvas">
    <div id="eg-viewport">
      <svg id="eg-edges" viewBox="0 0 ${LAYOUT_SIZE} ${LAYOUT_SIZE}" width="${LAYOUT_SIZE}" height="${LAYOUT_SIZE}">
        ${edgeMarkup}
      </svg>
      <div id="eg-nodes">
        ${nodeMarkup}
      </div>
    </div>
  </div>
  <div id="eg-legend">
    <span><i class="eg-legend-swatch" style="background:var(--eg-verified)"></i> Verified</span>
    <span><i class="eg-legend-swatch" style="background:var(--eg-inferred)"></i> Inferred</span>
  </div>
  <div id="eg-panel">
    <button id="eg-panel-close" aria-label="Close">&times;</button>
    <div id="eg-panel-body"></div>
  </div>
</div>
<script>window.__EMBER_GRAPH__ = ${dataJson};</script>
<script>${clientScript()}</script>
</body>
</html>
`;
}

export { computeLayout } from "./layout.js";
