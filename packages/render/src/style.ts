export function clientStyle(): string {
  return `
:root {
  --eg-bg: #0b0d12;
  --eg-panel-bg: #14171f;
  --eg-ink: #e8eaf0;
  --eg-muted: #8891a7;
  --eg-verified: #4fd1a5;
  --eg-inferred: #6c7ee1;
  --eg-accent: #f2a541;
}
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: var(--eg-bg); color: var(--eg-ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
#eg-app { position: relative; width: 100%; height: 100vh; overflow: hidden; }
html[data-art-embedded] #eg-header { display: none; }
html[data-art-embedded] #eg-app { height: 100vh; }
#eg-header { position: absolute; top: 0; left: 0; right: 0; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; z-index: 5; pointer-events: none; }
#eg-header * { pointer-events: auto; }
#eg-title { font-size: 15px; font-weight: 600; letter-spacing: 0.01em; }
#eg-title span { color: var(--eg-muted); font-weight: 400; }
#eg-search { background: var(--eg-panel-bg); border: 1px solid #262a35; color: var(--eg-ink); border-radius: 8px; padding: 8px 12px; font-size: 13px; width: 220px; }
#eg-canvas { position: absolute; inset: 0; cursor: grab; }
#eg-canvas:active { cursor: grabbing; }
#eg-viewport { position: absolute; top: 0; left: 0; width: 1000px; height: 1000px; transform-origin: 0 0; }
#eg-edges { position: absolute; top: 0; left: 0; width: 1000px; height: 1000px; overflow: visible; }
.eg-edge { transition: opacity 120ms ease; }
.eg-edge--dim { opacity: 0.08; }
.eg-edge--active { opacity: 1 !important; }
#eg-nodes { position: absolute; top: 0; left: 0; width: 1000px; height: 1000px; }
.eg-node { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; cursor: pointer; user-select: none; transition: opacity 120ms ease; }
.eg-node--dim { opacity: 0.15; }
.eg-node--active .eg-node-dot { box-shadow: 0 0 0 4px rgba(242, 165, 65, 0.35); }
.eg-node-dot { width: 34px; height: 34px; border-radius: 50%; background: var(--eg-panel-bg); border: 2px solid var(--eg-muted); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600; }
.eg-node--hub .eg-node-dot { width: 46px; height: 46px; border-color: var(--eg-accent); border-width: 3px; font-size: 13px; }
.eg-node-label { margin-top: 4px; font-size: 10px; color: var(--eg-muted); white-space: nowrap; max-width: 90px; overflow: hidden; text-overflow: ellipsis; }
#eg-panel { position: absolute; top: 0; right: -340px; width: 320px; height: 100%; background: var(--eg-panel-bg); border-left: 1px solid #262a35; padding: 20px; overflow-y: auto; transition: right 180ms ease; z-index: 6; }
#eg-panel.eg-panel--open { right: 0; }
#eg-panel-close { position: absolute; top: 14px; right: 14px; background: none; border: none; color: var(--eg-muted); font-size: 18px; cursor: pointer; }
.eg-panel-title { font-size: 17px; font-weight: 600; margin-right: 24px; }
.eg-panel-sub { color: var(--eg-muted); font-size: 13px; margin-top: 4px; }
.eg-panel-link { display: inline-block; margin-top: 10px; color: var(--eg-accent); font-size: 12px; text-decoration: none; }
.eg-panel-score { margin-top: 16px; font-size: 13px; }
.eg-panel-path { margin-top: 4px; font-size: 12px; color: var(--eg-muted); }
.eg-panel-edges-title { margin-top: 18px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--eg-muted); }
.eg-panel-edges { list-style: none; padding: 0; margin: 8px 0 0; font-size: 13px; }
.eg-panel-edges li { padding: 8px 0; border-top: 1px solid #232732; }
.eg-panel-edge-basis { color: var(--eg-muted); font-size: 11px; margin-top: 2px; }
.eg-badge { display: inline-block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; padding: 2px 6px; border-radius: 4px; margin-right: 6px; }
.eg-badge--verified { background: rgba(79, 209, 165, 0.15); color: var(--eg-verified); }
.eg-badge--inferred { background: rgba(108, 126, 225, 0.15); color: var(--eg-inferred); }
#eg-legend { position: absolute; bottom: 16px; left: 20px; font-size: 11px; color: var(--eg-muted); display: flex; gap: 14px; z-index: 5; }
#eg-legend span { display: inline-flex; align-items: center; gap: 6px; }
.eg-legend-swatch { width: 10px; height: 2px; display: inline-block; }
`;
}
