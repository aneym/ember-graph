import { describe, expect, it } from "vitest";
import { emptyGraph, validateGraph } from "../src/schema.js";

describe("validateGraph", () => {
  it("accepts an empty graph document", () => {
    const graph = emptyGraph();
    const result = validateGraph(graph);
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("rejects a document missing required fields", () => {
    const result = validateGraph({ version: 1 });
    expect(result.valid).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
  });

  it("rejects an edge with an invalid state", () => {
    const graph = emptyGraph();
    graph.people.push({ id: "a", name: "A", role: "", company: "", isHub: false });
    graph.people.push({ id: "b", name: "B", role: "", company: "", isHub: false });
    graph.edges.push({
      id: "e1",
      from: "a",
      to: "b",
      state: "maybe" as never,
      basis: "",
      overlapMonths: 0,
      companySizeFactor: 1,
      citations: [],
    });
    const result = validateGraph(graph);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.path.includes("state"))).toBe(true);
  });
});
