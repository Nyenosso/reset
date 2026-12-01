// Pure logica voor notities: geen DOM, geen opslag. Getest in tests/notes.test.mjs.

export const SOORTEN = { oefening: "Oefening", les: "Les" };

// Vaste categorieën per soort. Aanpassen = deze lijsten wijzigen.
export const CATEGORIEEN = {
  oefening: ["Warming-up", "Techniek", "Partnerwerk", "Zakwerk", "Conditie", "Kracht & core", "Cooling-down"],
  les: ["Bokszaktraining", "Basics"],
};

export function parseTags(input) {
  const seen = new Set();
  const out = [];
  for (const raw of String(input ?? "").split(",")) {
    const tag = raw.trim().replace(/^#+/, "").trim();
    const key = tag.toLowerCase();
    if (tag && !seen.has(key)) {
      seen.add(key);
      out.push(tag);
    }
  }
  return out;
}

export function defaultTitle(body) {
  const first = String(body ?? "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return first.length > 60 ? first.slice(0, 59).trimEnd() + "…" : first;
}

export function createNote(fields, now, id) {
  const type = fields.type === "les" ? "les" : "oefening";
  return {
    id,
    type,
    title: (fields.title ?? "").trim() || defaultTitle(fields.body) || "Zonder titel",
    category: fields.category ?? CATEGORIEEN[type][0],
    tags: fields.tags ?? [],
    body: fields.body ?? "",
    created: now,
    updated: now,
  };
}

export function updateNote(note, patch, now) {
  const next = { ...note, ...patch, updated: now };
  next.title = (next.title ?? "").trim() || defaultTitle(next.body) || "Zonder titel";
  return next;
}

export function allTags(notes) {
  const map = new Map();
  for (const n of notes) for (const t of n.tags) if (!map.has(t.toLowerCase())) map.set(t.toLowerCase(), t);
  return [...map.values()].sort((a, b) => a.localeCompare(b, "nl"));
}

export function filterNotes(notes, query = "", type = "alles") {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return notes
    .filter((n) => type === "alles" || n.type === type)
    .filter((n) => {
      const hay = [n.title, n.body, n.category, ...n.tags].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w.replace(/^#/, "")));
    })
    .sort((a, b) => b.updated - a.updated);
}

// Platte-tekstweergave van één notitie (export en back-up).
export function toText(note) {
  const lines = [`# ${note.title}`, `Soort: ${SOORTEN[note.type]}`, `Categorie: ${note.category}`];
  if (note.tags.length) lines.push(`Tags: ${note.tags.join(", ")}`);
  return `${lines.join("\n")}\n\n${note.body.trim()}\n`;
}

export const SEPARATOR = "\n---\n\n";

export function allToText(notes) {
  return [...notes]
    .sort((a, b) => a.type.localeCompare(b.type) || a.category.localeCompare(b.category, "nl") || a.title.localeCompare(b.title, "nl"))
    .map(toText)
    .join(SEPARATOR);
}

// Omgekeerde van toText: leest één blok tekst terug naar velden.
export function parseText(text) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  const fields = { type: "oefening", title: "", category: "", tags: [], body: "" };
  let i = 0;
  if (lines[i]?.startsWith("# ")) fields.title = lines[i++].slice(2).trim();
  for (; i < lines.length; i++) {
    const m = /^(Soort|Categorie|Tags):\s*(.*)$/.exec(lines[i]);
    if (!m) break;
    if (m[1] === "Soort") fields.type = m[2].trim().toLowerCase() === "les" ? "les" : "oefening";
    if (m[1] === "Categorie") fields.category = m[2].trim();
    if (m[1] === "Tags") fields.tags = parseTags(m[2]);
  }
  fields.body = lines.slice(i).join("\n").trim();
  return fields;
}
