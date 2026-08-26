import type {
  JournalNote,
  JournalSection,
  LabPanel,
  Medication,
  Patient,
  Utterance,
} from '../../types';

/* Expertstöd – the second pair of eyes during an ambient-captured samtal.
 *
 * The structuring engine writes the note; this module reads the same
 * conversation against the rest of the person's journal and surfaces what a
 * careful colleague would interject with:
 *
 *   • an uppmärksamhetssignal when the talk touches a registered warning
 *   • the prescription row when a medication the person stands on is named
 *   • what the journal last recorded under a sökord now being re-documented
 *   • a recent out-of-range lab value when prover come up
 *   • which journal categories the finished note will add rows to
 *
 * Deterministic and client-side like journalEngine; swap for a retrieval
 * backend behind the same signature. */

export interface AssistantInsight {
  kind: 'alert' | 'medication' | 'history' | 'lab' | 'derived';
  title: string;
  detail: string;
  /** Where the insight came from, printed under the detail. */
  source?: string;
}

// Codes accepted in the running draft; kept structural so the module does not
// depend on journalEngine's exported result type.
export interface StructureResultCodesLike {
  system: string;
  code: string;
  label: string;
  accepted: boolean;
}

interface AdviseInput {
  patient: Patient;
  utterances: Utterance[];
  draftSections: JournalSection[];
  draftCodes: StructureResultCodesLike[];
  previousNotes: JournalNote[];
  medications: Medication[];
  labPanels: LabPanel[];
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });

/** Words in an alert worth matching against the transcript. Short function
 *  words would fire constantly, so only substantial tokens count. */
function significantWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zåäöé-]+/i)
    .filter((w) => w.length >= 5);
}

const transcriptText = (utterances: Utterance[]) =>
  utterances
    .filter((u) => u.final)
    .map((u) => u.text)
    .join(' ')
    .toLowerCase();

function alertInsights(patient: Patient, transcript: string): AssistantInsight[] {
  const out: AssistantInsight[] = [];
  for (const alert of patient.alerts) {
    const hit = significantWords(alert).find((w) => transcript.includes(w));
    if (!hit) continue;
    out.push({
      kind: 'alert',
      title: 'Uppmärksamhetsinformation berörs',
      detail: alert,
      source: 'Registrerad varning i journalen',
    });
  }
  return out;
}

function medicationInsights(medications: Medication[], transcript: string): AssistantInsight[] {
  const out: AssistantInsight[] = [];
  for (const m of medications) {
    // "Metoprolol Sandoz" is spoken as "metoprolol" — match the product's
    // first word, which is the substance or brand staff actually say.
    const spoken = m.name.split(/\s+/)[0].toLowerCase();
    if (spoken.length < 4 || !transcript.includes(spoken)) continue;
    const status =
      m.status === 'expired'
        ? 'receptet är utgånget'
        : m.status === 'renewal-requested'
          ? 'förnyelse är begärd'
          : `${m.refillsLeft} uttag kvar`;
    out.push({
      kind: 'medication',
      title: `Står på ${m.name} ${m.strength}`,
      detail: `${m.dosage} · ${status}.`,
      source: `Förskrivet av ${m.prescriber}`,
    });
  }
  return out;
}

/** What the journal last said under a sökord the conversation is now filling —
 *  the "how was it last time" a colleague would have open. */
function historyInsights(
  draftSections: JournalSection[],
  previousNotes: JournalNote[],
  limit: number,
): AssistantInsight[] {
  const out: AssistantInsight[] = [];
  const activeSokord = draftSections
    .filter((s) => [s.text, ...(s.subsections ?? []).map((x) => x.text)].join('').trim())
    .map((s) => s.sokord);

  for (const sokord of activeSokord) {
    if (out.length >= limit) break;
    for (const note of previousNotes) {
      const section = note.sections.find((s) => s.sokord === sokord);
      const text = section
        ? [section.text, ...(section.subsections ?? []).map((x) => x.text)].join(' ').trim()
        : '';
      if (!text) continue;
      out.push({
        kind: 'history',
        title: `${sokord} – senast dokumenterat`,
        detail: text.length > 180 ? `${text.slice(0, 177)}…` : text,
        source: `Anteckning ${fmtDate(note.createdAt)}`,
      });
      break; // newest note that covers the sökord is enough
    }
  }
  return out;
}

const LAB_TALK = /\b(prov(er|svar|tagning)?|blodprov|labb?|hb\b|kalium|natrium|kreatinin|blodvärde|hba1c)\b/i;

function labInsights(labPanels: LabPanel[], transcript: string): AssistantInsight[] {
  if (!LAB_TALK.test(transcript)) return [];
  const out: AssistantInsight[] = [];
  for (const panel of labPanels) {
    if (panel.status !== 'ready') continue;
    for (const v of panel.values) {
      if (v.value >= v.refLo && v.value <= v.refHi) continue;
      out.push({
        kind: 'lab',
        title: `${v.analyte} ${v.value} ${v.unit} ${v.value > v.refHi ? '↑' : '↓'}`,
        detail: `Utanför referens ${v.refLo}–${v.refHi} ${v.unit}.`,
        source: `${panel.name}, ${fmtDate(panel.takenAt)}`,
      });
    }
  }
  return out.slice(0, 3);
}

/** The categories the finished note will fill in, so the clinician sees the
 *  journal building while they talk — diagnoses and läkemedel land in their
 *  own views the moment the note is saved. */
function derivedInsights(draftCodes: StructureResultCodesLike[]): AssistantInsight[] {
  const out: AssistantInsight[] = [];
  const dx = draftCodes.filter((c) => c.system === 'ICD-10-SE' && c.accepted);
  const atc = draftCodes.filter((c) => c.system === 'ATC' && c.accepted);
  if (dx.length) {
    out.push({
      kind: 'derived',
      title: 'Fylls i under Diagnoser',
      detail: dx.map((c) => `${c.label} (${c.code})`).join(', '),
      source: 'Läggs till i journalen när anteckningen sparas',
    });
  }
  if (atc.length) {
    out.push({
      kind: 'derived',
      title: 'Fylls i under Läkemedel',
      detail: atc.map((c) => `${c.label} (${c.code})`).join(', '),
      source: 'Läggs till i journalen när anteckningen sparas',
    });
  }
  return out;
}

export function adviseConversation(input: AdviseInput): AssistantInsight[] {
  const transcript = transcriptText(input.utterances);
  if (!transcript.trim()) return [];

  const mine = input.previousNotes
    .filter((n) => n.patientId === input.patient.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const meds = input.medications.filter((m) => m.patientId === input.patient.id);
  const labs = input.labPanels.filter((p) => p.patientId === input.patient.id);

  // Warnings first — that is the order a colleague would raise them in.
  return [
    ...alertInsights(input.patient, transcript),
    ...medicationInsights(meds, transcript),
    ...labInsights(labs, transcript),
    ...historyInsights(input.draftSections, mine, 3),
    ...derivedInsights(input.draftCodes),
  ].slice(0, 8);
}
