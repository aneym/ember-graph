import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  GraphConfigSchema,
  GraphDocumentSchema,
  emptyGraph,
  exportGraphJson,
  type GraphDocument,
} from "@embergraph/core";

export function graphPath(dir: string): string {
  return join(dir, "graph.json");
}

export function projectConfigPath(dir: string): string {
  return join(dir, "embergraph.config.json");
}

export function loadGraph(dir: string): GraphDocument {
  const path = graphPath(dir);
  if (!existsSync(path)) {
    throw new Error(`No graph.json found in ${dir}. Run "eg import" first.`);
  }
  const raw = JSON.parse(readFileSync(path, "utf8"));
  return GraphDocumentSchema.parse(raw);
}

export function loadGraphOrEmpty(dir: string): GraphDocument {
  return existsSync(graphPath(dir)) ? loadGraph(dir) : emptyGraph();
}

export function saveGraph(dir: string, graph: GraphDocument): void {
  writeFileSync(graphPath(dir), exportGraphJson(graph), "utf8");
}

export function loadProjectConfig(dir: string) {
  const path = projectConfigPath(dir);
  if (!existsSync(path)) return GraphConfigSchema.parse({});
  return GraphConfigSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

export function saveProjectConfig(dir: string, config: unknown): void {
  writeFileSync(projectConfigPath(dir), JSON.stringify(GraphConfigSchema.parse(config), null, 2), "utf8");
}
