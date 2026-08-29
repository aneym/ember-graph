# Ember Graph — Productization Brief

## Mission
Build **Ember Graph** end to end: an open-source, BYOK (bring-your-own-key), CLI-first tool that turns a user's own connection data into an interactive warm-path graph. Users can explore who in their network can introduce them to whom, visually, with evidence states (verified vs inferred edges).

Name: `ember-graph` (lowercase everywhere, like `aneym`). One word mark: "Ember Graph".

## What exists today (reference, not scaffolding)
A working single-file prototype exists at `/Users/aneyman/artifacts/kinetic-warm-path-map-current.html` (401KB). It contains:
- An embedded JSON `DATA` object: `connectors[]`, `companies[]`, `candidates[]`, each with overlap windows, prior scores, evidence states, citations
- A hand-rolled renderer: DOM nodes + SVG edges, custom pan/zoom camera, click-to-select, neighbor highlighting, connector "lens" mode
- A warm-path scoring formula: `min(overlap_months/24, 1) × company_size_factor × interaction_factor`
- Embedded-mode CSS hook: `html[data-art-embedded]` to strip chrome when iframed

Do NOT copy this file wholesale. Extract ideas and the data schema, rebuild clean.

## Architecture — three decoupled layers

### 1. Data layer (user-supplied, pluggable)
Users bring their own data via CSV/JSON or connectors:
- `people.csv` / `people.json` — nodes: id, name, role, company, linkedin url, avatar
- `edges.csv` / `edges.json` — connections: from, to, state (`verified`|`inferred`), basis (free text), overlap months, source citation
- Optional connectors: LinkedIn export CSV, Gmail contacts, generic CSV mapping

BYOK enrichment (all optional, keys provided by user at setup):
- Exa API key — person/company enrichment
- Proxycurl API key — LinkedIn profile data
- Apollo API key — org charts
- OpenAI/Anthropic API key — optional LLM-assisted edge inference from raw text

Keys live in `~/.embergraph/config.json` (chmod 600) or env vars. Never committed, never logged.

### 2. Engine layer (`@embergraph/core`)
- Schema + validation (JSON Schema or zod)
- Prior scoring: warm-path score per candidate given a connector graph — the formula above, with interaction_factor pairs configurable in a `config` file
- Calibration: edges marked confirmed/disproved by the user adjust future interaction factors (persist calibration state locally)
- Export: JSON (the graph document), and an embeddable HTML bundle

### 3. Output layer (`@embergraph/render` + CLI)
- Default renderer: static single-file HTML (self-contained, no CDN, works offline, embeddable in Notion via iframe)
- Renderer is also a library: any agent or developer can `import { renderGraph } from '@embergraph/render'` or just consume the JSON schema and build their own frontend however they want
- Document the JSON schema prominently in README so agents can build alternative frontends

## CLI (`embergraph`, bin `eg`)
```
eg init                 # interactive setup: pick data sources, paste API keys (BYOK), scaffold folders
eg import --csv ./people.csv     # ingest data into graph.json
eg enrich [--provider exa]       # optional, uses stored keys to fill gaps
eg score                # compute warm-path priors, write into graph
eg build                # generate dist/index.html (default renderer)
eg serve                # local preview server
eg ask "who can intro me to <company/person>"   # query the graph in the terminal
eg validate             # schema check
```
TypeScript, Node 20+, published shape ready for npm (`npx embergraph init`).

## Distribution
- Public GitHub repo under `aneym` org: `ember-graph`
- Monorepo: `packages/core`, `packages/render`, `packages/cli` (pnpm workspaces + turborepo or just pnpm)
- README must sell the thesis in 3 lines: "Juicebox searches strangers. Ember Graph maps the paths you already have. BYOK, open, yours."
- MIT license
- CI: GitHub Actions running typecheck + tests on PR
- Include `examples/kinetic/` with a fully de-identified or fictionalized sample dataset so the demo works with zero keys

## Non-goals (v1)
- No hosted service, no accounts, no server. 100% local + static output.
- No scraping infra. Enrichment is BYOK API calls only.
- No LinkedIn automation.

## Testing + verification requirements
- Unit tests for scoring, schema validation, CSV import, calibration
- `eg init → import → score → build` happy path must run end-to-end in CI with the fictional example dataset
- The built `dist/index.html` from the example must render nodes and edges (assert via a smoke test reading the file for expected node ids)

## Completion report required
Report back: repo structure, test results, how to run the demo, and any gaps.
