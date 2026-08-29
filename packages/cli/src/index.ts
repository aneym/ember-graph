#!/usr/bin/env node
import { resolve } from "node:path";
import { Command } from "commander";
import { runAsk } from "./commands/ask.js";
import { runBuild } from "./commands/build.js";
import { runEnrich, type EnrichmentProvider } from "./commands/enrich.js";
import { runImport } from "./commands/import.js";
import { runInit } from "./commands/init.js";
import { runScore } from "./commands/score.js";
import { runServe } from "./commands/serve.js";
import { runValidate } from "./commands/validate.js";

const program = new Command();

program
  .name("eg")
  .description("Ember Graph — map the warm paths your network already has.")
  .version("0.1.0");

program
  .command("init")
  .description("interactive setup: pick data sources, paste API keys (BYOK), scaffold folders")
  .option("--dir <path>", "project directory", ".")
  .option("--yes", "skip interactive prompts")
  .action(async (opts) => {
    await runInit({ dir: resolve(opts.dir), yes: opts.yes });
  });

program
  .command("import")
  .description("ingest people/edges data into graph.json")
  .option("--dir <path>", "project directory", ".")
  .option("--people <path>", "path to people.csv or people.json", "people.csv")
  .option("--edges <path>", "path to edges.csv or edges.json", "edges.csv")
  .action(async (opts) => {
    await runImport({ dir: resolve(opts.dir), people: resolve(opts.people), edges: resolve(opts.edges) });
  });

program
  .command("enrich")
  .description("optional: use a stored BYOK key to fill gaps in people data")
  .option("--dir <path>", "project directory", ".")
  .option("--provider <name>", "exa | proxycurl | apollo", "exa")
  .action(async (opts) => {
    await runEnrich({ dir: resolve(opts.dir), provider: opts.provider as EnrichmentProvider });
  });

program
  .command("score")
  .description("compute warm-path priors and write them into graph.json")
  .option("--dir <path>", "project directory", ".")
  .action(async (opts) => {
    await runScore({ dir: resolve(opts.dir) });
  });

program
  .command("build")
  .description("generate dist/index.html (default renderer)")
  .option("--dir <path>", "project directory", ".")
  .option("--out <path>", "output HTML path (default <dir>/dist/index.html)")
  .option("--title <title>", "document title")
  .action(async (opts) => {
    await runBuild({ dir: resolve(opts.dir), out: opts.out, title: opts.title });
  });

program
  .command("serve")
  .description("local preview server for dist/")
  .option("--dir <path>", "project directory", ".")
  .option("--port <port>", "port to listen on", "4321")
  .action(async (opts) => {
    await runServe({ dir: resolve(opts.dir), port: Number(opts.port) });
  });

program
  .command("ask <query>")
  .description('query the graph in the terminal, e.g. eg ask "who can intro me to Acme"')
  .option("--dir <path>", "project directory", ".")
  .action(async (query, opts) => {
    await runAsk({ dir: resolve(opts.dir), query });
  });

program
  .command("validate")
  .description("schema check for graph.json")
  .option("--dir <path>", "project directory", ".")
  .action(async (opts) => {
    const ok = await runValidate({ dir: resolve(opts.dir) });
    if (!ok) process.exitCode = 1;
  });

await program.parseAsync(process.argv);
