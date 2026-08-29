import { describe, expect, it } from "vitest";
import {
  computeEdgePrior,
  computeWarmPaths,
  interactionFactorFor,
  scoreGraphEdges,
} from "../src/scoring.js";
import type { Edge, GraphConfig, Person } from "../src/schema.js";

const config: GraphConfig = {
  priorFormula: "min(overlap_months/24, 1) x company_size_factor x interaction_factor",
  interactionFactors: {
    "founder x exec": 1,
    "ic x exec": 0.5,
    default: 0.5,
  },
};

const hub: Person = { id: "hub", name: "Hub", role: "founder", company: "Ember", isHub: true };
const connector: Person = { id: "connector", name: "Connector", role: "founder", company: "Ember", isHub: false };
const candidate: Person = { id: "candidate", name: "Candidate", role: "exec", company: "Acme", isHub: false };

describe("interactionFactorFor", () => {
  it("matches role pairs order-independently", () => {
    expect(interactionFactorFor(connector, candidate, config)).toBe(1);
    expect(interactionFactorFor(candidate, connector, config)).toBe(1);
  });

  it("falls back to default when no pair matches", () => {
    const stranger: Person = { id: "s", name: "S", role: "designer", company: "X", isHub: false };
    expect(interactionFactorFor(connector, stranger, config)).toBe(0.5);
  });
});

describe("computeEdgePrior", () => {
  const people = new Map([
    [connector.id, connector],
    [candidate.id, candidate],
  ]);

  it("verified edges always score 1", () => {
    const edge: Edge = {
      id: "e1",
      from: hub.id,
      to: connector.id,
      state: "verified",
      basis: "coworkers",
      overlapMonths: 3,
      companySizeFactor: 0.2,
      citations: [],
    };
    expect(computeEdgePrior(edge, people, config)).toBe(1);
  });

  it("caps overlap months at 24 for full months factor", () => {
    const edge: Edge = {
      id: "e2",
      from: connector.id,
      to: candidate.id,
      state: "inferred",
      basis: "co-employment",
      overlapMonths: 48,
      companySizeFactor: 0.7,
      citations: [],
    };
    // months factor is capped at 1, so score = 1 x 0.7 x 1 (founder x exec)
    expect(computeEdgePrior(edge, people, config)).toBe(0.7);
  });

  it("scales linearly below the 24-month cap", () => {
    const edge: Edge = {
      id: "e3",
      from: connector.id,
      to: candidate.id,
      state: "inferred",
      basis: "co-employment",
      overlapMonths: 12,
      companySizeFactor: 1,
      citations: [],
    };
    // months factor = 0.5, size = 1, interaction = 1 -> 0.5
    expect(computeEdgePrior(edge, people, config)).toBe(0.5);
  });
});

describe("scoreGraphEdges", () => {
  it("attaches a score to every edge", () => {
    const edges: Edge[] = [
      {
        id: "e1",
        from: hub.id,
        to: connector.id,
        state: "verified",
        basis: "coworkers",
        overlapMonths: 0,
        companySizeFactor: 1,
        citations: [],
      },
      {
        id: "e2",
        from: connector.id,
        to: candidate.id,
        state: "inferred",
        basis: "co-employment",
        overlapMonths: 24,
        companySizeFactor: 0.6,
        citations: [],
      },
    ];
    const scored = scoreGraphEdges(edges, [hub, connector, candidate], config);
    expect(scored[0]?.score).toBe(1);
    expect(scored[1]?.score).toBe(0.6);
  });
});

describe("computeWarmPaths", () => {
  it("finds the best multiplicative path from the hub", () => {
    const edges: Edge[] = scoreGraphEdges(
      [
        {
          id: "e1",
          from: hub.id,
          to: connector.id,
          state: "verified",
          basis: "coworkers",
          overlapMonths: 0,
          companySizeFactor: 1,
          citations: [],
        },
        {
          id: "e2",
          from: connector.id,
          to: candidate.id,
          state: "inferred",
          basis: "co-employment",
          overlapMonths: 24,
          companySizeFactor: 0.6,
          citations: [],
        },
      ],
      [hub, connector, candidate],
      config,
    );

    const paths = computeWarmPaths(hub.id, edges, [hub, connector, candidate]);
    const candidatePath = paths.find((p) => p.personId === candidate.id);
    expect(candidatePath?.score).toBe(0.6);
    expect(candidatePath?.path).toEqual([hub.id, connector.id, candidate.id]);
  });

  it("prefers a higher-scoring path when multiple exist", () => {
    const weak: Person = { id: "weak", name: "Weak", role: "ic", company: "X", isHub: false };
    const edges: Edge[] = scoreGraphEdges(
      [
        { id: "e1", from: hub.id, to: connector.id, state: "verified", basis: "", overlapMonths: 0, companySizeFactor: 1, citations: [] },
        { id: "e2", from: hub.id, to: weak.id, state: "verified", basis: "", overlapMonths: 0, companySizeFactor: 1, citations: [] },
        { id: "e3", from: connector.id, to: candidate.id, state: "inferred", basis: "", overlapMonths: 24, companySizeFactor: 0.9, citations: [] },
        { id: "e4", from: weak.id, to: candidate.id, state: "inferred", basis: "", overlapMonths: 6, companySizeFactor: 0.9, citations: [] },
      ],
      [hub, connector, candidate, weak],
      config,
    );
    const paths = computeWarmPaths(hub.id, edges, [hub, connector, candidate, weak]);
    const candidatePath = paths.find((p) => p.personId === candidate.id);
    expect(candidatePath?.path).toEqual([hub.id, connector.id, candidate.id]);
  });
});
