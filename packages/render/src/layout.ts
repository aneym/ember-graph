import type { Edge, GraphDocument, Person } from "@embergraph/core";

export interface PositionedNode {
  id: string;
  x: number;
  y: number;
  ring: 0 | 1 | 2;
}

const SIZE = 1000;
const CENTER = SIZE / 2;
const RING1_RADIUS = SIZE * 0.28;
const RING2_RADIUS = SIZE * 0.46;

function findHub(graph: GraphDocument): Person | undefined {
  if (graph.hub.personId) {
    const byId = graph.people.find((p) => p.id === graph.hub.personId);
    if (byId) return byId;
  }
  const flagged = graph.people.find((p) => p.isHub);
  if (flagged) return flagged;
  return graph.people[0];
}

/**
 * Places the hub at the center, its verified connections on an inner ring,
 * and everyone else on an outer ring clustered near the connector that
 * introduces them (so paths read as short, legible arcs rather than crossing
 * lines across the whole canvas).
 */
export function computeLayout(graph: GraphDocument): Map<string, PositionedNode> {
  const positions = new Map<string, PositionedNode>();
  const hub = findHub(graph);
  if (!hub) return positions;

  positions.set(hub.id, { id: hub.id, x: CENTER, y: CENTER, ring: 0 });

  const edgesByPerson = new Map<string, Edge[]>();
  for (const edge of graph.edges) {
    edgesByPerson.set(edge.from, [...(edgesByPerson.get(edge.from) ?? []), edge]);
    edgesByPerson.set(edge.to, [...(edgesByPerson.get(edge.to) ?? []), edge]);
  }

  const connectorIds = graph.edges
    .filter((e) => (e.from === hub.id || e.to === hub.id) && e.state === "verified")
    .map((e) => (e.from === hub.id ? e.to : e.from));
  const uniqueConnectors = [...new Set(connectorIds)];

  uniqueConnectors.forEach((id, index) => {
    const angle = (2 * Math.PI * index) / Math.max(uniqueConnectors.length, 1) - Math.PI / 2;
    positions.set(id, {
      id,
      x: CENTER + RING1_RADIUS * Math.cos(angle),
      y: CENTER + RING1_RADIUS * Math.sin(angle),
      ring: 1,
    });
  });

  const placedIds = new Set(positions.keys());
  const remaining = graph.people.filter((p) => !placedIds.has(p.id));

  // Group remaining people by the ring-1 connector they're closest to (first edge found).
  const groups = new Map<string, Person[]>();
  const ungrouped: Person[] = [];
  for (const person of remaining) {
    const connectorEdge = (edgesByPerson.get(person.id) ?? []).find(
      (e) => positions.get(e.from)?.ring === 1 || positions.get(e.to)?.ring === 1,
    );
    if (!connectorEdge) {
      ungrouped.push(person);
      continue;
    }
    const connectorId = positions.get(connectorEdge.from)?.ring === 1 ? connectorEdge.from : connectorEdge.to;
    groups.set(connectorId, [...(groups.get(connectorId) ?? []), person]);
  }

  const totalSlots = Math.max(uniqueConnectors.length, 1);
  uniqueConnectors.forEach((connectorId, connectorIndex) => {
    const members = groups.get(connectorId) ?? [];
    const baseAngle = (2 * Math.PI * connectorIndex) / totalSlots - Math.PI / 2;
    const spread = (2 * Math.PI) / totalSlots / Math.max(members.length + 1, 2);
    members.forEach((person, memberIndex) => {
      const angle = baseAngle - (spread * (members.length - 1)) / 2 + spread * memberIndex;
      positions.set(person.id, {
        id: person.id,
        x: CENTER + RING2_RADIUS * Math.cos(angle),
        y: CENTER + RING2_RADIUS * Math.sin(angle),
        ring: 2,
      });
    });
  });

  ungrouped.forEach((person, index) => {
    const angle = (2 * Math.PI * index) / Math.max(ungrouped.length, 1) - Math.PI / 2;
    positions.set(person.id, {
      id: person.id,
      x: CENTER + RING2_RADIUS * 1.15 * Math.cos(angle),
      y: CENTER + RING2_RADIUS * 1.15 * Math.sin(angle),
      ring: 2,
    });
  });

  return positions;
}

export const LAYOUT_SIZE = SIZE;
