import { emptyGraph } from "@embergraph/core";
import { describe, expect, it } from "vitest";
import { renderGraph } from "../src/index.js";

describe("renderGraph", () => {
  it("produces a self-contained HTML document with node ids and no external references", () => {
    const graph = emptyGraph();
    graph.hub = { personId: "hub", name: "Hub Person" };
    graph.people = [
      { id: "hub", name: "Hub Person", role: "Founder", company: "Ember", isHub: true },
      { id: "connector-1", name: "Connie Connector", role: "Founder", company: "Acme", isHub: false },
      { id: "candidate-1", name: "Cammy Candidate", role: "Exec", company: "Acme", isHub: false },
    ];
    graph.edges = [
      { id: "e1", from: "hub", to: "connector-1", state: "verified", basis: "coworkers", overlapMonths: 0, companySizeFactor: 1, citations: [], score: 1 },
      { id: "e2", from: "connector-1", to: "candidate-1", state: "inferred", basis: "co-employment", overlapMonths: 18, companySizeFactor: 0.6, citations: [], score: 0.45 },
    ];
    graph.warmPaths = [{ personId: "candidate-1", score: 0.45, path: ["hub", "connector-1", "candidate-1"] }];

    const html = renderGraph(graph, { title: "Kinetic Example" });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Kinetic Example");
    expect(html).toContain('data-id="hub"');
    expect(html).toContain('data-id="connector-1"');
    expect(html).toContain('data-id="candidate-1"');
    expect(html).toContain('data-id="e1"');
    expect(html).toContain('data-id="e2"');
    expect(html).toContain("__EMBER_GRAPH__");
    expect(html).not.toMatch(/https?:\/\/(cdn|unpkg|jsdelivr)/i);
    expect(html).not.toContain('<script src="http');
    expect(html).not.toContain('<link rel="stylesheet" href="http');
  });

  it("escapes untrusted-looking names to avoid HTML injection", () => {
    const graph = emptyGraph();
    graph.people = [{ id: "p1", name: '<img src=x onerror=alert(1)>', role: "", company: "", isHub: true }];
    const html = renderGraph(graph);
    expect(html).not.toContain("<img src=x onerror=alert(1)>");
  });
});
