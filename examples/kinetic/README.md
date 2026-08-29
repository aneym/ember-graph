# examples/kinetic

A fully fictionalized sample dataset — no real people, companies, or profiles — so the
`eg init → import → score → build` path works with zero API keys.

Robin Ash (the hub) has four verified coworkers, each of whom has two inferred
connections to a candidate at another company. Run the demo from the repo root:

```
mkdir -p /tmp/ember-graph-demo
pnpm --filter embergraph exec eg init --dir /tmp/ember-graph-demo --yes
pnpm --filter embergraph exec eg import \
  --dir /tmp/ember-graph-demo \
  --people examples/kinetic/people.csv \
  --edges examples/kinetic/edges.csv
pnpm --filter embergraph exec eg score --dir /tmp/ember-graph-demo
pnpm --filter embergraph exec eg build --dir /tmp/ember-graph-demo
open /tmp/ember-graph-demo/dist/index.html
```
