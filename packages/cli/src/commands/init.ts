import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readUserConfig, writeUserConfig, type UserConfig } from "../config.js";
import { projectConfigPath, saveProjectConfig } from "../graph-io.js";
import { ask, askYesNo } from "../prompt.js";

const PEOPLE_TEMPLATE = "id,name,role,company,linkedin,avatar,isHub\n";
const EDGES_TEMPLATE = "id,from,to,state,basis,overlapMonths,companySizeFactor,citations\n";

const DEFAULT_INTERACTION_FACTORS = {
  "founder x co-founder": 1,
  "founder x exec": 1,
  "board x founder": 1,
  "exec x exec": 0.8,
  "ic x exec": 0.5,
  default: 0.5,
};

export interface InitOptions {
  dir: string;
  yes?: boolean;
}

export async function runInit(options: InitOptions): Promise<void> {
  const dir = options.dir;
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const nonInteractive = options.yes || !process.stdin.isTTY;

  let wantsKeys = false;
  if (!nonInteractive) {
    console.log("Ember Graph setup\n");
    wantsKeys = await askYesNo("Add a BYOK enrichment API key now?", false);
  }

  if (wantsKeys) {
    const config: UserConfig = readUserConfig();
    for (const provider of ["exa", "proxycurl", "apollo", "openai", "anthropic"] as const) {
      const value = await ask(`  ${provider} key (leave blank to skip)`);
      if (value) config.keys[provider] = value;
    }
    writeUserConfig(config);
    console.log("Keys saved to ~/.embergraph/config.json (chmod 600).\n");
  }

  if (!existsSync(join(dir, "people.csv"))) {
    writeFileSync(join(dir, "people.csv"), PEOPLE_TEMPLATE, "utf8");
  }
  if (!existsSync(join(dir, "edges.csv"))) {
    writeFileSync(join(dir, "edges.csv"), EDGES_TEMPLATE, "utf8");
  }
  if (!existsSync(projectConfigPath(dir))) {
    saveProjectConfig(dir, {
      priorFormula: "min(overlap_months/24, 1) x company_size_factor x interaction_factor",
      interactionFactors: DEFAULT_INTERACTION_FACTORS,
    });
  }

  console.log(`Initialized an Ember Graph project in ${dir}`);
  console.log("Next steps:");
  console.log(`  1. Fill in ${join(dir, "people.csv")} and ${join(dir, "edges.csv")}`);
  console.log("  2. eg import --people people.csv --edges edges.csv");
  console.log("  3. eg score");
  console.log("  4. eg build");
}
