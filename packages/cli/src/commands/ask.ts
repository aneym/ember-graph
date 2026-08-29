import { loadGraph } from "../graph-io.js";

export interface AskOptions {
  dir: string;
  query: string;
}

export async function runAsk(options: AskOptions): Promise<void> {
  const graph = loadGraph(options.dir);
  const needle = options.query.trim().toLowerCase();
  if (!needle) {
    console.log("Usage: eg ask \"<name or company>\"");
    return;
  }

  const matches = graph.people.filter(
    (p) => p.name.toLowerCase().includes(needle) || p.company.toLowerCase().includes(needle),
  );

  if (matches.length === 0) {
    console.log(`No one in the graph matches "${options.query}".`);
    return;
  }

  const warmById = new Map(graph.warmPaths.map((w) => [w.personId, w]));
  const ranked = [...matches].sort((a, b) => (warmById.get(b.id)?.score ?? 0) - (warmById.get(a.id)?.score ?? 0));

  for (const person of ranked) {
    const warm = warmById.get(person.id);
    console.log(`\n${person.name} — ${person.role || "?"} at ${person.company || "?"}`);
    if (warm) {
      const pathNames = warm.path.map((id) => graph.people.find((p) => p.id === id)?.name ?? id);
      console.log(`  warm-path score: ${warm.score.toFixed(2)}`);
      console.log(`  path: ${pathNames.join(" -> ")}`);
    } else if (person.isHub) {
      console.log("  this is you (the hub).");
    } else {
      console.log("  no path to this person yet — run \"eg score\" after importing edges.");
    }
  }
}
