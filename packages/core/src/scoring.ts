import type { Edge, GraphConfig, Person, WarmPathScore } from "./schema.js";

const MONTHS_TO_FULL_PRIOR = 24;

/**
 * interaction factor is looked up by "roleA x roleB" (order-independent) in
 * config.interactionFactors, falling back to config.interactionFactors.default.
 */
export function interactionFactorFor(a: Person, b: Person, config: GraphConfig): number {
  const roleA = a.role.trim().toLowerCase();
  const roleB = b.role.trim().toLowerCase();
  const keyForward = `${roleA} x ${roleB}`;
  const keyBackward = `${roleB} x ${roleA}`;
  const factors = config.interactionFactors;
  if (keyForward in factors) return factors[keyForward] as number;
  if (keyBackward in factors) return factors[keyBackward] as number;
  return factors.default ?? 0.5;
}

/** Verified edges (a direct, confirmed connection) always carry a prior of 1. */
export function computeEdgePrior(
  edge: Edge,
  people: Map<string, Person>,
  config: GraphConfig,
): number {
  if (edge.state === "verified") return 1;

  const from = people.get(edge.from);
  const to = people.get(edge.to);
  const monthsFactor = Math.min(edge.overlapMonths / MONTHS_TO_FULL_PRIOR, 1);
  const interactionFactor = from && to ? interactionFactorFor(from, to, config) : (config.interactionFactors.default ?? 0.5);
  const prior = monthsFactor * edge.companySizeFactor * interactionFactor;
  return Math.round(prior * 1000) / 1000;
}

export function scoreGraphEdges(
  edges: Edge[],
  people: Person[],
  config: GraphConfig,
): Edge[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  return edges.map((edge) => ({
    ...edge,
    score: computeEdgePrior(edge, byId, config),
  }));
}

interface AdjacencyEntry {
  neighbor: string;
  weight: number;
}

function buildAdjacency(edges: Edge[]): Map<string, AdjacencyEntry[]> {
  const adjacency = new Map<string, AdjacencyEntry[]>();
  for (const edge of edges) {
    const weight = edge.score ?? 0;
    if (weight <= 0) continue;
    for (const [a, b] of [
      [edge.from, edge.to],
      [edge.to, edge.from],
    ] as const) {
      const list = adjacency.get(a) ?? [];
      list.push({ neighbor: b, weight });
      adjacency.set(a, list);
    }
  }
  return adjacency;
}

/**
 * Best-path warm score from the hub to every reachable person, where a path's
 * score is the product of its edge scores (multiplicative "best path" search,
 * i.e. Dijkstra over -log(weight)).
 */
export function computeWarmPaths(
  hubId: string,
  edges: Edge[],
  people: Person[],
): WarmPathScore[] {
  const adjacency = buildAdjacency(edges);
  const best = new Map<string, number>([[hubId, 1]]);
  const prev = new Map<string, string>();
  const visited = new Set<string>();
  const peopleIds = new Set(people.map((p) => p.id));

  while (true) {
    let currentId: string | undefined;
    let currentScore = -1;
    for (const [id, score] of best) {
      if (!visited.has(id) && score > currentScore) {
        currentId = id;
        currentScore = score;
      }
    }
    if (currentId === undefined) break;
    visited.add(currentId);

    const neighbors = adjacency.get(currentId) ?? [];
    for (const { neighbor, weight } of neighbors) {
      const candidateScore = currentScore * weight;
      const existing = best.get(neighbor) ?? -1;
      if (candidateScore > existing) {
        best.set(neighbor, candidateScore);
        prev.set(neighbor, currentId);
      }
    }
  }

  const results: WarmPathScore[] = [];
  for (const personId of peopleIds) {
    if (personId === hubId || !best.has(personId)) continue;
    const path: string[] = [personId];
    let cursor = personId;
    while (prev.has(cursor)) {
      cursor = prev.get(cursor) as string;
      path.unshift(cursor);
    }
    results.push({
      personId,
      score: Math.round((best.get(personId) as number) * 1000) / 1000,
      path,
    });
  }
  return results.sort((a, b) => b.score - a.score);
}
