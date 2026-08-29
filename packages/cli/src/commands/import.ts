import { readFileSync } from "node:fs";
import {
  parseEdgesCsv,
  parseEdgesJson,
  parsePeopleCsv,
  parsePeopleJson,
  type Edge,
  type Person,
} from "@embergraph/core";
import { loadGraphOrEmpty, loadProjectConfig, saveGraph } from "../graph-io.js";

export interface ImportOptions {
  dir: string;
  people: string;
  edges: string;
}

function isJson(path: string): boolean {
  return path.toLowerCase().endsWith(".json");
}

function loadPeople(path: string): Person[] {
  const text = readFileSync(path, "utf8");
  return isJson(path) ? parsePeopleJson(text) : parsePeopleCsv(text);
}

function loadEdges(path: string): Edge[] {
  const text = readFileSync(path, "utf8");
  return isJson(path) ? parseEdgesJson(text) : parseEdgesCsv(text);
}

export async function runImport(options: ImportOptions): Promise<void> {
  const people = loadPeople(options.people);
  const edges = loadEdges(options.edges);

  const graph = loadGraphOrEmpty(options.dir);
  const config = loadProjectConfig(options.dir);

  graph.people = people;
  graph.edges = edges;
  graph.config = config;
  graph.generated = new Date().toISOString();

  const hub = people.find((p) => p.isHub);
  if (hub) graph.hub = { personId: hub.id, name: hub.name };

  saveGraph(options.dir, graph);
  console.log(`Imported ${people.length} people and ${edges.length} edges into graph.json`);
}
