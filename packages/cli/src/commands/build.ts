import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { renderGraph } from "@embergraph/render";
import { loadGraph } from "../graph-io.js";

export interface BuildOptions {
  dir: string;
  out?: string;
  title?: string;
}

export async function runBuild(options: BuildOptions): Promise<void> {
  const graph = loadGraph(options.dir);
  const outPath = resolve(options.out ?? join(options.dir, "dist", "index.html"));
  mkdirSync(dirname(outPath), { recursive: true });

  const html = renderGraph(graph, { title: options.title ?? graph.hub.name ?? "Ember Graph" });
  writeFileSync(outPath, html, "utf8");

  console.log(`Built ${outPath}`);
}
