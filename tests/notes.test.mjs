import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseTags, defaultTitle, createNote, updateNote, allTags, filterNotes,
  toText, allToText, parseText, SEPARATOR, CATEGORIEEN,
} from "../site/notes.js";

test("parseTags: komma's, # weg, dubbele weg (hoofdletterongevoelig)", () => {
  assert.deepEqual(parseTags(" #pads, beginners,, Pads , linker hoek "), ["pads", "beginners", "linker hoek"]);
  assert.deepEqual(parseTags(""), []);
});

test("defaultTitle: eerste niet-lege regel, ingekort", () => {
  assert.equal(defaultTitle("\n  Jab-cross op de zak\nrest"), "Jab-cross op de zak");
  assert.equal(defaultTitle("x".repeat(80)).length, 60);
  assert.equal(defaultTitle(""), "");
});

test("createNote: standaardwaarden", () => {
  const n = createNote({ body: "1-2-3\nuitleg" }, 1000, "a");
  assert.equal(n.title, "1-2-3");
  assert.equal(n.type, "oefening");
  assert.equal(n.category, CATEGORIEEN.oefening[0]);
  assert.equal(n.created, 1000);
});

test("updateNote: lege titel valt terug op eerste regel", () => {
  const n = updateNote(createNote({ title: "Oud", body: "x" }, 1, "a"), { title: " ", body: "Nieuw\n…" }, 2);
  assert.equal(n.title, "Nieuw");
  assert.equal(n.updated, 2);
  assert.equal(n.created, 1);
});

test("filterNotes: soort, zoekwoorden in titel/tekst/tags, nieuwste eerst", () => {
  const a = createNote({ type: "oefening", title: "Jab", body: "op de zak", tags: ["pads"] }, 1, "a");
  const b = createNote({ type: "les", title: "Basics week 1", body: "jab cross" }, 2, "b");
  assert.deepEqual(filterNotes([a, b]).map((n) => n.id), ["b", "a"]);
  assert.deepEqual(filterNotes([a, b], "jab", "oefening").map((n) => n.id), ["a"]);
  assert.deepEqual(filterNotes([a, b], "#pads").map((n) => n.id), ["a"]);
  assert.deepEqual(filterNotes([a, b], "jab op de").map((n) => n.id), ["a"]);
});

test("allTags: uniek en gesorteerd", () => {
  const a = createNote({ tags: ["pads", "Duo"] }, 1, "a");
  const b = createNote({ tags: ["duo", "beginners"] }, 1, "b");
  assert.deepEqual(allTags([a, b]), ["beginners", "Duo", "pads"]);
});

test("toText ↔ parseText: heen en terug zonder verlies", () => {
  const n = createNote({ type: "les", title: "Basics 1", category: "Basics", tags: ["beginners", "duo"], body: "Warming-up\n\n1-2 op pads" }, 1, "a");
  const back = parseText(toText(n));
  assert.deepEqual(back, { type: "les", title: "Basics 1", category: "Basics", tags: ["beginners", "duo"], body: "Warming-up\n\n1-2 op pads" });
});

test("allToText: blokken gescheiden en elk leesbaar", () => {
  const a = createNote({ title: "A", body: "a" }, 1, "a");
  const b = createNote({ type: "les", title: "B", body: "b" }, 1, "b");
  const parts = allToText([b, a]).split(SEPARATOR);
  assert.equal(parts.length, 2);
  assert.equal(parseText(parts[0]).title, "B");
});
