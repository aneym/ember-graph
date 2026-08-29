import { existsSync, readFileSync } from "node:fs";
import { validateGraph } from "@embergraph/core";
import { graphPath } from "../graph-io.js";

export interface ValidateOptions {
  dir: string;
}

export async function runValidate(options: ValidateOptions): Promise<boolean> {
  const path = graphPath(options.dir);
  if (!existsSync(path)) {
    console.error(`No graph.json found at ${path}. Run "eg import" first.`);
    return false;
  }

  const raw = JSON.parse(readFileSync(path, "utf8"));
  const result = validateGraph(raw);

  if (result.valid) {
    console.log(`${path} is valid.`);
    return true;
  }

  console.error(`${path} has ${result.issues.length} issue(s):`);
  for (const issue of result.issues) {
    console.error(`  - ${issue.path || "(root)"}: ${issue.message}`);
  }
  return false;
}
