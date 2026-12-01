# CLAUDE.md

## Wie en waarvoor

Groepstrainer (kick)boksen sinds 2019, zelf trainend sinds 2017, personal trainer (in opleiding, werkt als PT sinds mei 2026). Geeft bokszaktraining en Basics (kickboksen voor beginners, een concept van de sportschool) bij Indoor Action: lessen van 60 min, meestal ~20 en max. 32 deelnemers, gemengd niveau, vaak in tweetallen.
Materiaal: bokszakken, handschoenen, pads, trapkussens, slam balls, gewichtjes 1–2 kg, flexibeams, lichaamsgewicht. Géén kettlebells, barbells, halters, medicineballen of cardiomachines.
Nummering (orthodox): 1 jab · 2 cross · 3 linkerhoek · 4 rechterhoek · 9/10 linker/rechter lowkick · 11/12 linker/rechter bodyshot.

## Hoe je met de gebruiker praat (altijd)

- Nederlands. Oefeningnamen mogen Engels blijven.
- **Bronvermelding bij elke bewering** die niet uit dit project zelf komt, met link. Geen bron = zeg dat het je eigen redenering is.
- **Eerst controleren, dan zeggen.** Zoek op in plaats van uit je geheugen te antwoorden; controleer een claim in meer dan één bron. Lukt dat niet, zeg dan hoe zeker je bent.
- Maak onderscheid tussen **wetenschappelijk bewijs**, **richtlijnen** (ACSM, NSCA, bonden) en **praktijk/mening**. Zeg het als er weinig onderzoek is.
- **Eerlijk, geen meepraten.** Spreek tegen als iets niet klopt, ook ongevraagd en ook over bestaande lessen of ideeën. Wees een sparringpartner: geef een advies, niet alleen opties.

## De app

Een blanco notitie-app voor oefeningen en lessen. De gebruiker bouwt hem **zelf stap voor stap uit**; voeg alleen toe waar om gevraagd wordt. De vorige app (FightLab, tot commit `dbcf110`) is bewust verwijderd: te druk, te veel functies, te veel tekst. Herhaal dat niet.

- Eén scherm met een leeg tekstvak. Bewaren vraagt soort (Oefening/Les), titel, vaste categorie en vrije tags.
- Lijst met zoeken en filter op soort. Export van alles als één `.txt`-bestand.
- Telefoon eerst (iPhone), werkt offline (service worker), opslag in `localStorage` van de browser.
- Combinaties staan ín oefeningen, niet als apart type.

### Bestanden

```
site/index.html    opmaak (geen framework, geen build)
site/style.css     stijl; kleuren als variabelen bovenaan, met donkere modus
site/app.js        gedrag en opslag
site/notes.js      pure logica (titel, tags, zoeken, tekstformaat) + vaste CATEGORIEEN
site/sw.js         offline cache; verhoog CACHE ("notities-vN") bij elke wijziging aan site/
site/reset.css     CSS-reset van de gebruiker
tests/             node:test voor notes.js
scripts/serve.mjs  lokale server
```

### Regels

- **Geen dataverlies.** Opslagsleutel `notities.v1` (array van `{id, type, title, category, tags[], body, created, updated}`). Verander je de vorm, schrijf dan een migratie die oude data inleest; gooi nooit iets weg.
- Het tekstformaat (`toText`/`parseText`) blijft terug te lezen: `# Titel`, `Soort:`, `Categorie:`, `Tags:`, lege regel, tekst.
- Minimalistisch: warme lichte achtergrond, bijna zwarte tekst, één accentkleur, geen decoratie. Raakvlakken ≥ 44 px. Zo min mogelijk tekst in de interface.
- Geen dependencies en geen buildstap zonder goede reden.
- Pure logica in `notes.js` met een test; daarna de UI.

### Commando's

```bash
npm start   # http://localhost:3000
npm test    # unit tests
```

Hosting: Netlify publiceert de map `site/` (zie `netlify.toml`).
