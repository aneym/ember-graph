import { EdgeSchema, PersonSchema, type Edge, type Person } from "./schema.js";

/** Parses RFC 4180-ish CSV: quoted fields, escaped quotes ("") and commas inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const char = src[i];
    if (inQuotes) {
      if (char === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }
    field += char;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

export function csvToRecords(text: string): Record<string, string>[] {
  const rows = parseCsv(text);
  if (rows.length === 0) return [];
  const [header, ...rest] = rows as [string[], ...string[][]];
  return rest.map((row) => {
    const record: Record<string, string> = {};
    header.forEach((key, index) => {
      record[key.trim()] = (row[index] ?? "").trim();
    });
    return record;
  });
}

function parseListField(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split("|")
    .map((v) => v.trim())
    .filter(Boolean);
}

export function parsePeopleCsv(text: string): Person[] {
  return csvToRecords(text).map((record) =>
    PersonSchema.parse({
      id: record.id,
      name: record.name,
      role: record.role ?? "",
      company: record.company ?? "",
      linkedin: record.linkedin || undefined,
      avatar: record.avatar || undefined,
      isHub: record.isHub === "true" || record.is_hub === "true",
    }),
  );
}

export function parseEdgesCsv(text: string): Edge[] {
  return csvToRecords(text).map((record, index) =>
    EdgeSchema.parse({
      id: record.id || `edge-${index}`,
      from: record.from,
      to: record.to,
      state: record.state,
      basis: record.basis ?? "",
      overlapMonths: record.overlapMonths ? Number(record.overlapMonths) : record.overlap_months ? Number(record.overlap_months) : 0,
      companySizeFactor: record.companySizeFactor
        ? Number(record.companySizeFactor)
        : record.company_size_factor
          ? Number(record.company_size_factor)
          : 1,
      citations: parseListField(record.citations),
    }),
  );
}

export function parsePeopleJson(text: string): Person[] {
  const raw = JSON.parse(text);
  const list = Array.isArray(raw) ? raw : raw.people;
  return list.map((entry: unknown) => PersonSchema.parse(entry));
}

export function parseEdgesJson(text: string): Edge[] {
  const raw = JSON.parse(text);
  const list = Array.isArray(raw) ? raw : raw.edges;
  return list.map((entry: unknown) => EdgeSchema.parse(entry));
}
