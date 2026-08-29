import { describe, expect, it } from "vitest";
import { parseCsv, parseEdgesCsv, parsePeopleCsv } from "../src/csv.js";

describe("parseCsv", () => {
  it("splits simple rows", () => {
    expect(parseCsv("a,b,c\n1,2,3")).toEqual([
      ["a", "b", "c"],
      ["1", "2", "3"],
    ]);
  });

  it("handles quoted fields with embedded commas and escaped quotes", () => {
    const text = 'name,note\n"Doe, Jane","She said ""hi"""';
    expect(parseCsv(text)).toEqual([
      ["name", "note"],
      ["Doe, Jane", 'She said "hi"'],
    ]);
  });
});

describe("parsePeopleCsv", () => {
  it("parses people rows into Person objects", () => {
    const csv = "id,name,role,company,linkedin,isHub\nhub,Hub Person,Founder,Ember,https://linkedin.com/in/hub,true\nconn,Connector,Founder,Acme,,false";
    const people = parsePeopleCsv(csv);
    expect(people).toHaveLength(2);
    expect(people[0]).toMatchObject({ id: "hub", name: "Hub Person", isHub: true });
    expect(people[1]).toMatchObject({ id: "conn", isHub: false, linkedin: undefined });
  });
});

describe("parseEdgesCsv", () => {
  it("parses edge rows and coerces numeric fields", () => {
    const csv =
      "id,from,to,state,basis,overlapMonths,companySizeFactor,citations\ne1,hub,conn,verified,coworkers,0,1,\ne2,conn,cand,inferred,co-employment,18,0.7,https://a.example|https://b.example";
    const edges = parseEdgesCsv(csv);
    expect(edges).toHaveLength(2);
    expect(edges[1]).toMatchObject({
      overlapMonths: 18,
      companySizeFactor: 0.7,
      citations: ["https://a.example", "https://b.example"],
    });
  });
});
