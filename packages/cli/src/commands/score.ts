import { computeWarmPaths, scoreGraphEdges } from "@embergraph/core";
import { loadGraph, saveGraph } from "../graph-io.js";

export interface ScoreOptions {
  dir: string;
}

export async function runScore(options: ScoreOptions): Promise<void> {
  const graph = loadGraph(options.dir);

  const hub = graph.hub.personId ?? graph.people.find((p) => p.isHub)?.id;
  if (!hub) {
    throw new Error("No hub person found. Mark one person isHub=true (or set hub.personId in graph.json) before scoring.");
  }
  graph.hub.personId = hub;

  graph.edges = scoreGraphEdges(graph.edges, graph.people, graph.config);
  graph.warmPaths = computeWarmPaths(hub, graph.edges, graph.people);
  graph.generated = new Date().toISOString();

  saveGraph(options.dir, graph);
  console.log(`Scored ${graph.edges.length} edges. Warm paths computed for ${graph.warmPaths.length} people.`);
}
