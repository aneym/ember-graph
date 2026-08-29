import type { GraphDocument } from "./schema.js";

export function exportGraphJson(graph: GraphDocument): string {
  return JSON.stringify(graph, null, 2);
}
