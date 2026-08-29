# Ember Graph

Juicebox searches strangers. Ember Graph maps the paths you already have. BYOK, open, yours.

Ember Graph is a CLI-first tool that turns your own connection data — coworkers, alumni,
investors, whoever you actually know — into an interactive warm-path graph. It scores how
warm a path to any person really is, and it renders the result as a single self-contained
HTML file you can open locally or drop into Notion.

Everything runs on your machine. There's no hosted service, no account, and no server.
Enrichment providers (Exa, Proxycurl, Apollo, an LLM for edge inference) are bring-your-own-key
and entirely optional — the core tool works from a CSV.

## Quick start

```sh
pnpm install
pnpm run build

# scaffold a project (non-interactive, skips BYOK prompts)
pnpm --filter embergraph exec eg init --dir ./my-graph --yes

# import the fictional example dataset (works with zero API keys)
pnpm --filter embergraph exec eg import \
  --dir ./my-graph \
  --people examples/kinetic/people.csv \
  --edges examples/kinetic/edges.csv

# compute warm-path scores, then render
pnpm --filter embergraph exec eg score --dir ./my-graph
pnpm --filter embergraph exec eg build --dir ./my-graph

open ./my-graph/dist/index.html
```

Once published, the same flow works as `npx embergraph init`.

## CLI

```
eg init                 interactive setup: pick data sources, paste API keys (BYOK), scaffold folders
eg import                ingest --people/--edges (CSV or JSON) into graph.json
eg enrich [--provider]   optional, uses stored keys to fill gaps (exa | proxycurl | apollo)
eg score                 compute warm-path priors, write into graph.json
eg build                 generate dist/index.html (default renderer)
eg serve                 local preview server for dist/
eg ask "<query>"         query the graph in the terminal by name or company
eg validate              schema check for graph.json
```

Run `eg <command> --help` for flags. All commands take `--dir <path>` (default: current directory).

## BYOK keys

Keys are stored in `~/.embergraph/config.json` (created with `chmod 600`), or read from
environment variables: `EMBERGRAPH_EXA_KEY`, `EMBERGRAPH_PROXYCURL_KEY`, `EMBERGRAPH_APOLLO_KEY`,
`EMBERGRAPH_OPENAI_KEY`, `EMBERGRAPH_ANTHROPIC_KEY`. Nothing is ever committed or logged.

## Data model

You bring your own data as `people.csv`/`people.json` and `edges.csv`/`edges.json`. Both
CSV and JSON accept the same fields as the JSON graph document below.

**Person**

| field | type | notes |
| --- | --- | --- |
| `id` | string | stable identifier |
| `name` | string | |
| `role` | string | free text; also used to look up `interactionFactors` pairs |
| `company` | string | |
| `linkedin` | string? | |
| `avatar` | string? | |
| `isHub` | boolean | exactly one person should be the hub (you) |

**Edge**

| field | type | notes |
| --- | --- | --- |
| `id` | string | |
| `from` / `to` | string | person ids |
| `state` | `"verified" \| "inferred"` | verified = you actually know this connection exists; inferred = a guess from public data |
| `basis` | string | free-text evidence for the edge |
| `overlapMonths` | number | months of co-employment/overlap backing an inferred edge |
| `companySizeFactor` | number (0–1) | how tightly the two people would have interacted, given company size |
| `citations` | string[] | source URLs (`\|`-joined in CSV) |
| `score` | number? | written by `eg score`; not user-supplied |

The full graph document (`graph.json`, written by `eg import`/`eg score`) is:

```jsonc
{
  "version": 1,
  "generated": "2026-08-29T00:00:00.000Z",
  "hub": { "personId": "robin-ash", "name": "Robin Ash" },
  "people": [ /* Person[] */ ],
  "edges": [ /* Edge[] */ ],
  "config": {
    "priorFormula": "min(overlap_months/24, 1) x company_size_factor x interaction_factor",
    "interactionFactors": { "founder x exec": 1, "exec x exec": 0.8, "ic x exec": 0.5, "default": 0.5 }
  },
  "warmPaths": [
    { "personId": "sana-iqbal", "score": 0.6, "path": ["robin-ash", "justin-lyle", "sana-iqbal"] }
  ]
}
```

This is deliberately plain JSON so any agent or developer can consume it and build their own
frontend, `import { renderGraph } from "@embergraph/render"` to reuse ours, or point another
tool at `graph.json` directly.

## Scoring

A verified edge (you directly know the connection) always scores `1`. An inferred edge scores:

```
min(overlap_months / 24, 1) × company_size_factor × interaction_factor
```

`interaction_factor` is looked up from `config.interactionFactors` by the two people's `role`
values (order-independent, e.g. `"founder x exec"` matches either direction), falling back to
`interactionFactors.default`. A person's warm-path score to the hub is the product of edge
scores along the best (highest-scoring) path — see `packages/core/src/scoring.ts`.

### Calibration

When you confirm or disprove a specific edge, `@embergraph/core`'s `applyCalibration` nudges
that role pair's `interactionFactor` up (confirmed) or down (disproved), so future scoring in
the same domain gets more accurate. Calibration state is meant to be persisted locally
alongside the project (not sent anywhere).

## Packages

- `packages/core` — schema (zod), CSV/JSON import, scoring, calibration, export
- `packages/render` — `renderGraph(graph, options)`, a self-contained-HTML renderer (no CDN dependencies, works offline, embeds cleanly via `<iframe>` — set `data-art-embedded` on `<html>` to strip the header chrome)
- `packages/cli` — the `eg`/`embergraph` binary

## Development

```sh
pnpm install
pnpm run typecheck
pnpm run build
pnpm run test
```

## Examples

Every dataset in `examples/` is fully simulated — no real people, companies, or
profiles. See [examples/PRIVACY.md](./examples/PRIVACY.md). Never commit a real
network export to this repo.

## License

MIT — see [LICENSE](./LICENSE).
