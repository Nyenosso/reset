import {
  SOORTEN, CATEGORIEEN, parseTags, defaultTitle, createNote, updateNote,
  allTags, filterNotes, allToText,
} from "./notes.js";

const KEY_NOTES = "notities.v1";
const KEY_CONCEPT = "notities.concept";
const KEY_HUIDIG = "notities.huidig";

const $ = (id) => document.getElementById(id);
const el = {
  schrijf: $("schrijf"), lijst: $("lijst"), tekst: $("tekst"), details: $("details"),
  zoek: $("zoek"), items: $("items"), leeg: $("leeg"),
  blad: $("blad"), form: $("blad-form"), titel: $("f-titel"), categorie: $("f-categorie"),
  tags: $("f-tags"), suggesties: $("f-suggesties"), verwijder: $("verwijder"),
};

// ---------- opslag ----------
function lees(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function schrijf(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    alert("Opslaan lukt niet: het geheugen van de browser is vol of geblokkeerd.");
  }
}

let notes = lees(KEY_NOTES, []);
let huidigId = lees(KEY_HUIDIG, null);
if (!notes.some((n) => n.id === huidigId)) huidigId = null;
let soortFilter = "alles";
let wachtend = null;

const huidig = () => notes.find((n) => n.id === huidigId) ?? null;
const bewaarNotes = () => schrijf(KEY_NOTES, notes);
const nieuwId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// ---------- schrijven ----------
function toonSchrijf() {
  const n = huidig();
  el.tekst.value = n ? n.body : lees(KEY_CONCEPT, "");
  schrijf(KEY_HUIDIG, huidigId);
  el.lijst.hidden = true;
  el.schrijf.hidden = false;
  werkKnopBij();
}

function werkKnopBij() {
  el.details.textContent = huidigId ? "Details" : "Bewaar";
  el.details.hidden = !huidigId && !el.tekst.value.trim();
}

function flush() {
  if (!wachtend) return;
  clearTimeout(wachtend);
  wachtend = null;
  const n = huidig();
  if (n && n.body !== el.tekst.value) {
    notes = notes.map((x) => (x.id === n.id ? updateNote(x, { body: el.tekst.value }, Date.now()) : x));
    bewaarNotes();
  }
}

el.tekst.addEventListener("input", () => {
  if (huidigId) {
    clearTimeout(wachtend);
    wachtend = setTimeout(flush, 300);
  } else {
    schrijf(KEY_CONCEPT, el.tekst.value);
  }
  werkKnopBij();
});

// ---------- bewaren (bottom sheet) ----------
function vulCategorieen(soort, gekozen) {
  const lijst = [...CATEGORIEEN[soort]];
  if (gekozen && !lijst.includes(gekozen)) lijst.push(gekozen);
  el.categorie.replaceChildren(...lijst.map((c) => new Option(c, c, false, c === gekozen)));
}

function vulSuggesties() {
  const gekozen = new Set(parseTags(el.tags.value).map((t) => t.toLowerCase()));
  el.suggesties.replaceChildren(
    ...allTags(notes)
      .filter((t) => !gekozen.has(t.toLowerCase()))
      .map((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = t;
        b.setAttribute("aria-label", `Tag ${t} toevoegen`);
        b.addEventListener("click", () => {
          el.tags.value = [...parseTags(el.tags.value), t].join(", ");
          vulSuggesties();
        });
        return b;
      }),
  );
}

const gekozenSoort = () => el.form.elements.soort.value;

el.details.addEventListener("click", () => {
  flush();
  const n = huidig();
  const soort = n ? n.type : "oefening";
  el.form.elements.soort.value = soort;
  el.titel.value = n ? n.title : defaultTitle(el.tekst.value);
  vulCategorieen(soort, n ? n.category : CATEGORIEEN[soort][0]);
  el.tags.value = n ? n.tags.join(", ") : "";
  el.verwijder.hidden = !n;
  vulSuggesties();
  el.blad.showModal();
});

el.form.addEventListener("change", (e) => {
  if (e.target.name !== "soort") return;
  const soort = gekozenSoort();
  vulCategorieen(soort, CATEGORIEEN[soort].includes(el.categorie.value) ? el.categorie.value : CATEGORIEEN[soort][0]);
});
el.tags.addEventListener("input", vulSuggesties);
$("annuleer").addEventListener("click", () => el.blad.close());
el.blad.addEventListener("click", (e) => {
  if (e.target === el.blad) el.blad.close(); // tik op de achtergrond
});

el.form.addEventListener("submit", () => {
  const velden = {
    type: gekozenSoort(),
    title: el.titel.value,
    category: el.categorie.value,
    tags: parseTags(el.tags.value),
    body: el.tekst.value,
  };
  const nu = Date.now();
  if (huidigId) {
    notes = notes.map((x) => (x.id === huidigId ? updateNote(x, velden, nu) : x));
  } else {
    const n = createNote(velden, nu, nieuwId());
    notes = [...notes, n];
    huidigId = n.id;
    schrijf(KEY_CONCEPT, "");
    schrijf(KEY_HUIDIG, huidigId);
  }
  bewaarNotes();
  werkKnopBij();
});

// Twee keer tikken om te verwijderen (geen pop-up nodig).
function resetVerwijder() {
  el.verwijder.textContent = "Verwijderen";
  delete el.verwijder.dataset.zeker;
}
el.blad.addEventListener("close", resetVerwijder);
el.verwijder.addEventListener("click", () => {
  if (!el.verwijder.dataset.zeker) {
    el.verwijder.dataset.zeker = "1";
    el.verwijder.textContent = "Zeker? Tik nogmaals";
    return;
  }
  notes = notes.filter((x) => x.id !== huidigId);
  bewaarNotes();
  huidigId = null;
  schrijf(KEY_CONCEPT, "");
  el.blad.close();
  toonSchrijf();
});

// ---------- lijst ----------
function toonLijst() {
  flush();
  el.schrijf.hidden = true;
  el.lijst.hidden = false;
  renderLijst();
}

function renderLijst() {
  const gevonden = filterNotes(notes, el.zoek.value, soortFilter);
  const volgorde = [...CATEGORIEEN.oefening, ...CATEGORIEEN.les];
  const groepen = new Map();
  for (const n of gevonden) {
    const kop = soortFilter === "alles" ? `${SOORTEN[n.type]} · ${n.category}` : n.category;
    if (!groepen.has(kop)) groepen.set(kop, { n, items: [] });
    groepen.get(kop).items.push(n);
  }
  const rang = ({ n }) => (n.type === "les" ? 100 : 0) + (volgorde.indexOf(n.category) + 1 || 50);
  const gesorteerd = [...groepen.entries()].sort((a, b) => rang(a[1]) - rang(b[1]));

  el.items.replaceChildren(
    ...gesorteerd.map(([kop, { items }]) => {
      const sec = document.createElement("section");
      sec.className = "groep";
      const h = document.createElement("h2");
      h.textContent = kop;
      sec.append(h);
      for (const n of items) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "item";
        const t = document.createElement("strong");
        t.textContent = n.title;
        const sub = document.createElement("span");
        const rest = n.body.split("\n").map((l) => l.trim()).filter((l) => l && l !== n.title)[0] ?? "";
        sub.textContent = [n.tags.map((x) => `#${x}`).join(" "), rest].filter(Boolean).join(" · ");
        b.append(t, sub);
        b.addEventListener("click", () => {
          huidigId = n.id;
          toonSchrijf();
        });
        sec.append(b);
      }
      return sec;
    }),
  );
  el.leeg.hidden = gevonden.length > 0;
  el.leeg.textContent = notes.length ? "Niets gevonden." : "Nog niets bewaard.";
}

$("naar-lijst").addEventListener("click", toonLijst);
$("terug").addEventListener("click", toonSchrijf);
$("nieuw").addEventListener("click", () => {
  huidigId = null;
  schrijf(KEY_CONCEPT, "");
  toonSchrijf();
  el.tekst.focus();
});
el.zoek.addEventListener("input", renderLijst);
for (const b of document.querySelectorAll(".filter button")) {
  b.addEventListener("click", () => {
    soortFilter = b.dataset.soort;
    for (const x of document.querySelectorAll(".filter button")) x.setAttribute("aria-pressed", String(x === b));
    renderLijst();
  });
}

$("exporteer").addEventListener("click", async () => {
  if (!notes.length) return;
  const datum = new Date().toISOString().slice(0, 10);
  const bestand = new File([allToText(notes)], `notities-${datum}.txt`, { type: "text/plain" });
  if (navigator.canShare?.({ files: [bestand] })) {
    try {
      await navigator.share({ files: [bestand] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(bestand);
  a.download = bestand.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// ---------- start ----------
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => document.hidden && flush());
navigator.storage?.persist?.().catch(() => {});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
toonSchrijf();
