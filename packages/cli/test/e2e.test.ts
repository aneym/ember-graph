import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runBuild } from "../src/commands/build.js";
import { runImport } from "../src/commands/import.js";
import { runInit } from "../src/commands/init.js";
import { runScore } from "../src/commands/score.js";
import { runValidate } from "../src/commands/validate.js";
import { graphPath } from "../src/graph-io.js";

const PEOPLE_CSV = `id,name,role,company,linkedin,avatar,isHub
hub,Ada Hub,Founder,Ember Apps,https://linkedin.com/in/ada,,true
justin,Justin Connector,Founder,Ember Apps,https://linkedin.com/in/justin,,false
jamie,Jamie Candidate,Chief People Officer,Brooklinen,https://linkedin.com/in/jamie,,false
`;

const EDGES_CSV = `id,from,to,state,basis,overlapMonths,companySizeFactor,citations
e1,hub,justin,verified,Current coworkers at Ember Apps,0,1,
e2,justin,jamie,inferred,Justin hired 40+ while she ran People,18,0.7,https://example.com/a|https://example.com/b
`;

describe("eg init -> import -> score -> build happy path", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "embergraph-e2e-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("runs end to end and produces a valid, renderable graph", async () => {
    await runInit({ dir, yes: true });
    expect(existsSync(join(dir, "people.csv"))).toBe(true);
    expect(existsSync(join(dir, "edges.csv"))).toBe(true);

    writeFileSync(join(dir, "people.csv"), PEOPLE_CSV, "utf8");
    writeFileSync(join(dir, "edges.csv"), EDGES_CSV, "utf8");

    await runImport({ dir, people: join(dir, "people.csv"), edges: join(dir, "edges.csv") });
    expect(existsSync(graphPath(dir))).toBe(true);

    const valid = await runValidate({ dir });
    expect(valid).toBe(true);

    await runScore({ dir });
    const scored = JSON.parse(readFileSync(graphPath(dir), "utf8"));
    expect(scored.edges[0].score).toBe(1);
    expect(scored.warmPaths.length).toBeGreaterThan(0);
    const jamiePath = scored.warmPaths.find((w: { personId: string }) => w.personId === "jamie");
    expect(jamiePath).toBeDefined();
    expect(jamiePath.score).toBeGreaterThan(0);
    expect(jamiePath.path).toEqual(["hub", "justin", "jamie"]);

    await runBuild({ dir });
    const htmlPath = join(dir, "dist", "index.html");
    expect(existsSync(htmlPath)).toBe(true);
    const html = readFileSync(htmlPath, "utf8");
    expect(html).toContain('data-id="hub"');
    expect(html).toContain('data-id="justin"');
    expect(html).toContain('data-id="jamie"');
    expect(html).toContain("Ada Hub");
  });
});
