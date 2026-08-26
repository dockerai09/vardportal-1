# Architecture

One care portal, two entrances. Patients handle their own errands from a 1177-style
start page; care staff draft and sign journal notes from *För vårdpersonal*. Both
sides meet in the same record. A visual explainer for clinical audiences lives in the
project artifact "Inside Vårdportalen"; this document is the repo-side summary.

## The big picture

```mermaid
flowchart LR
  P(["🙋 Patient — at home"])
  S(["🩺 Care staff — För vårdpersonal"])

  subgraph engine["Drafting engine"]
    D["Dictation or typing"] --> T["Structured into sökord<br/>+ code suggestions"] --> G{"Required sökord<br/>filled?"}
  end

  subgraph record["The shared record — in the browser today"]
    J[("The journal<br/>signed notes")]
    H[("The health record<br/>medications · bookings<br/>results · messages")]
  end

  S -->|"tells it once"| D
  G -->|"review + sign"| J
  G -.->|"stays a draft"| T
  J -->|"readable once signed"| P
  P -->|"books · renews · messages"| H
  H -->|"results · receipts back"| P
  S -.->|"planned: approve & reply"| H
  record -.->|"future plug-in point"| TC["Regional journal system<br/>e.g. TakeCare"]
```

Dotted edges are planned or future, not yet built: staff have no view for approving
renewals or answering messages (the portal simulates those responses), and no real
journal system is connected.

## Sample use case

Anna Lindqvist (undersköterska, Hemtjänst Södermalm Nord) and Britta Nilsson exist in
the seed data, so every step below can be replayed in the running app.

```mermaid
sequenceDiagram
  actor Anna as Anna Lindqvist<br/>(undersköterska)
  participant VP as Vårdportalen
  participant R as Shared record
  actor Britta as Britta Nilsson<br/>(patient)

  Note over Anna,Britta: 07:30 — home visit, ankles more swollen than last week
  Anna->>VP: 07:40 — dictates 30 s in her own words
  VP->>VP: sorts text under sökord (Status, Åtgärd…)
  VP-->>Anna: draft note + completeness warnings
  Anna->>R: 07:50 — signs → note enters Journalen
  Britta->>R: 14:00 — opens Journalen on her tablet
  R-->>Britta: Anna's signed note
  Britta->>R: 14:05 — orders refill of Alvedon
  R-->>Britta: "förnyelse begärd" + receipt in Inkorg
  Note over R: request addressed to Dr. Wahlström (approval simulated in the prototype)
```

## Where each box lives in the code

| Diagram box | Source |
| --- | --- |
| Dictation or typing | `src/features/journalautomatisering/useDictation.ts` (one-shot and ambient modes), `NewNote.tsx`, `LiveEncounter.tsx` |
| Structured into sökord + codes | `src/services/journalEngine.ts`, templates in `src/data/templates.ts` |
| Required sökord filled? (sign gate) | `canSign` in `src/services/journalEngine.ts`, used by `NewNote.tsx` / `NoteEditor.tsx` |
| The journal | `src/services/noteStore.tsx` |
| The health record | `src/services/healthStore.tsx` |
| Patient e-services | `src/pages/Medications.tsx`, `Appointments.tsx`, `LabResults.tsx`, `Inbox.tsx`, `Certificates.tsx`, `SymptomGuide.tsx` |
| Seed people and data | `src/data/journal.ts`, `src/data/health.ts` |

Both stores persist to `localStorage` and every mutation passes through the store, so
swapping demo storage for a real backend (the dashed TakeCare box) is a change to
`noteStore.tsx` / `healthStore.tsx` alone — screens, templates and the sign gate stay
as they are.

## Compared with TakeCare

Vårdportalen is not a TakeCare replacement. TakeCare is the system of record; this
prototype explores the layer where notes are *drafted* and where patients serve
themselves. The key difference for a dictated observation: the medical-secretary
transcription queue (hours–days) becomes software (seconds), and the person who saw
the patient signs while memory is fresh. Patients read the note in the same portal
right after signing, instead of via a separate national service.
