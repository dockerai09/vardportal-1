# 1177 Vårdportalen

A Swedish regional healthcare portal modelled on [1177.se/Stockholm](https://www.1177.se/Stockholm/),
built as a base for new features. The first of those — **journalautomatisering** — is included.
It covers both physicians and omvårdnadspersonal, and writes the note *during* the patient
conversation rather than after it.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle
```

## What's here

**Public portal** — the parts that mirror 1177: start page with region banner and current
articles, six top-level categories, article pages, site search, and *Hitta vård* with
filtering by type, municipality and opening hours.

**E-tjänster** — the person's own side of the portal. Mock BankID login (`/logga-in`)
signs you in either as a privatperson or as vårdpersonal:

| Route | Purpose |
| --- | --- |
| `/e-tjanster` | Start page: Översikt, Vårdval, Provhantering, Läkemedelstjänster … |
| `/e-tjanster/journalen` | Journalen — the categories a record is divided into |
| `/e-tjanster/journalen/oversikt` | **Journalöversikt** — every record about you, newest first |

Journalöversikt is where the loop closes. A record expands into the note exactly as the
journal prints it — date, *Registrerad av*, note type, then the sökord the caretaker
filled in during the conversation, sub-headings and all. Notes are searchable, filterable
by signed status, and downloadable as text. The remaining e-tjänster tabs are routed but
say plainly that they are not part of this demo.

**Journalautomatisering** (`/for-vardpersonal`) — the new feature:

| Route | Purpose |
| --- | --- |
| `/for-vardpersonal` | Overview: counts by status, filterable note list |
| `/for-vardpersonal/samtal` | **Samtalsläge** — record the patient conversation, note fills in live |
| `/for-vardpersonal/ny` | Dictate or type a visit afterwards, generate a structured draft |
| `/for-vardpersonal/anteckning/:id` | Review, edit, code, sign; audit trail |

There are two ways in, and they end at the same review screen:

**Samtalsläge — `samtal → granska → signera`.** The clinician starts recording at the
top of the encounter and talks to the patient normally. Each finished utterance is
attributed to a speaker and re-run through the engine, so the draft on the right fills
in while the conversation happens. Nothing is written up afterwards.

The point is that documenting should cost the caretaker as little attention as possible:

- **Nobody presses a button per turn.** The speaker control sits on *Automatiskt* and
  `guessSpeaker()` reads it off the sentence — third-person reference to the patient,
  clinical verbs, measurements and questions put to the patient mean the clinician;
  first person plus an experiencing verb means the patient. Turns it was unsure about
  are tagged **kontrollera** and counted next to the timer, so what needs a glance is
  obvious and everything else is left alone. The toggle still pins a speaker when the
  automatic reading is not wanted.
- **An interrupted conversation is not lost.** The session is mirrored to storage as it
  runs; reopening the page offers it back with the number of lines and when they were
  saved. Finishing or discarding clears it.
- **Spoken measurements become journal values.** "blodtryck 130 över 80" is written as
  `130/80 mmHg`, "sex komma åtta" as `6,8`, and a bare glucose value gets `mmol/L` —
  which is what stops the quality check complaining about a value that was said aloud
  perfectly clearly. A count ("kontrollerades 3 gånger") is left alone.

**Diktering — `diktera → granska → signera`.** The original flow, for when the note is
written after the visit.

Both flows share the same review screen, which carries two more shortcuts:

- **Snabbfraser.** Each field offers the sentences staff write again and again —
  normalstatus per organ system for a physician, routine insatser and follow-up for
  omvårdnad. Tapping one appends it, so it combines with dictated text instead of
  replacing it. They live in [`src/data/phrases.ts`](src/data/phrases.ts), keyed by
  heading.
- **Flytta text mellan sökord.** Moving a misfiled sentence is the correction staff make
  most often, and by hand it means cutting from one box and pasting into another. The
  mode splits every sökord into sentences and gives each one a target dropdown, so it
  takes a single choice.

1. Speech comes from the Web Speech API (`sv-SE`). In samtalsläge the recogniser is
   respawned on every silence timeout, so a session survives a whole consultation.
   Browsers without speech support fall back to typing utterances by hand.
2. `structureConversation()` / `structureNote()` distribute the text across the sökord
   of the **selected template** and report a confidence per section.
3. KVÅ, ICD-10-SE and ATC codes are proposed. Anything below 0.8 confidence stays
   unchecked and needs a human to confirm it.
4. Quality checks run before signing. A missing required sökord blocks signing
   outright; vague wording, value judgements about the person, measurements quoted
   without a value, a diagnosis without an ICD code, an ordination without a dose, and
   suicidality mentioned without a documented risk assessment all raise warnings.
5. Every create, edit and status change is appended to the note's audit trail. The
   recorded conversation is stored with the note as its underlag. Signed notes are
   read-only until explicitly reopened for correction.

### Templates

The set of sökord belongs to the template, not to the application, and a template may
nest sub-sökord one level deep. `src/data/templates.ts` is the whole registry:

| Template | Professions | Sökord |
| --- | --- | --- |
| Omvårdnadsanteckning | Undersköterska, Sjuksköterska, Fysioterapeut | Kontaktorsak\*, Anamnes, Status, Bedömning, Åtgärd\*, Planering |
| Omvårdnadsanteckning – psykiatri | + Psykolog, Kurator | Kontaktorsak\*, Psykiskt status, Somatiskt status, Omvårdnadsstatus (Sömn / Nutrition / Elimination / Aktivitet / Hygien), Utförda åtgärder\* (Stöd / Samtal / Träning / Permission / Läkemedel), Bedömning, Planering |
| Läkaranteckning | Läkare | Kontaktorsak\*, Anamnes\*, Status (per organsystem), Bedömning\*, Diagnos\*, Ordination, Plan |
| Akutanteckning | Läkare, Sjuksköterska | Kontaktorsak\*, Anamnes\*, Status (Vitalparametrar / Allmäntillstånd / Riktat status), Bedömning\*, Diagnos, Åtgärd\*, Plan |

\* = required; signing is blocked while it is empty.

The default template is picked from the user's profession *and* their ward — a nurse at
NSP-Avdelning 25 lands on the psychiatric template, not the hemtjänst one.

### Why speaker attribution matters

The browser gives no diarisation, so the clinician marks who is talking (Patient /
Vårdgivare / Annan) and can re-assign any line afterwards by clicking it. That label does
three things:

1. **It steers classification.** What a patient says is anamnes, and is pushed *away*
   from Åtgärd, Ordination and Diagnos — filing a patient's own account under an åtgärd
   would claim in the journal that care was given.
2. **It rewrites the voice.** A journal note is written *about* the patient, so text the
   patient spoke is converted to third person on its way into the note: "jag sov dåligt"
   becomes "patienten sov dåligt", "känner mig dåsig" becomes "känner sig dåsig". The
   clinician's own words are left alone — their assessment is theirs to phrase.
3. **It never touches the transcript.** The recorded conversation is stored verbatim
   alongside the note, so every sentence in the note can be checked against what was
   actually said.

Greetings are stripped from sentences that carry content, and turns that are only
pleasantries are dropped rather than filed.

## Structure

```
src/
  services/journalEngine.ts   the structuring engine — cue lexicon, classifier, code rules, quality checks
  services/noteStore.tsx      note CRUD + persistence (localStorage today)
  services/auth.tsx           mock identity — staff sessions and patient sessions
  components/JournalBody.tsx  the note as the journal prints it, shared by both sides
  data/templates.ts           note templates: sökord, nesting, required flags, per-profession access
  features/journalautomatisering/
    Dashboard.tsx  LiveEncounter.tsx  NewNote.tsx  NoteEditor.tsx  parts.tsx  useDictation.ts
  pages/                      public portal pages + e-tjänster and Journalen
  data/                       mock content, facilities, patients, caretakers, seed notes
  types/                      shared domain types
```

## Extending it

The structuring engine is deterministic and runs client-side, so the app works with no
backend. To move it server-side or onto an LLM, replace `structureNote()` and
`structureConversation()` in [`src/services/journalEngine.ts`](src/services/journalEngine.ts) —
they are the only things the UI calls, and `StructureResult` is the contract. An LLM
would take the same inputs: the template's headings and the speaker-labelled turns.
Likewise `noteStore.tsx` is the only module that touches persistence; swapping
localStorage for an API or a FHIR `DocumentReference` endpoint is a change to that file
alone.

Adding a template to `TEMPLATES` in [`src/data/templates.ts`](src/data/templates.ts) is
enough to make it selectable, structurable and signable — the engine scores against
whatever headings it declares, and the editor renders their nesting. Add cue phrases to
`CUES` and code rules to `CODE_RULES` to tune classification without touching any
component.

## Trying the whole loop

1. `/logga-in` → **Som vårdpersonal** → *Enxhi Sharra, NSP-Avdelning 25*.
2. **● Starta samtal**. The psychiatric template and Amir Haddadi are already selected,
   because that is her ward. Record, or type turns if the browser has no speech support.
3. **Avsluta och granska**, then sign.
4. `/logga-in` → **Som privatperson** → *Amir Haddadi* → **Journalen** →
   **Visa journalöversikt**. The note is there, in the journal's own format.

## Note

All patient data, staff and clinical content is fabricated. This is a demonstration
portal and is not medical advice, nor is it a certified journal system. Speech
recognition uses the browser's Web Speech API, which in Chrome sends audio to a cloud
service — that is a data-protection decision before any real patient conversation is
recorded, and `useDictation.ts` is the single seam to swap for an on-premise recogniser.
