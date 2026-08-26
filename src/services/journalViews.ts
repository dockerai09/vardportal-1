import type {
  JournalNote,
  LabPanel,
  Medication,
  Patient,
  Vaccination,
} from '../types';
import { caretakerById } from './noteStore';

/* Journalen's category views, derived from what the record actually holds
 * instead of being stored twice. A diagnosis exists because a clinician
 * accepted an ICD-10 code in a note; a läkemedelsrad exists because there is
 * a prescription or an accepted ATC code. Deriving keeps every category in
 * step with the notes the caretakers sign — nothing to sync, nothing stale. */

export type DerivedCategory =
  | 'Diagnoser'
  | 'Läkemedel'
  | 'Provsvar'
  | 'Vaccinationer'
  | 'Uppmärksamhetsinformation'
  | 'Vårdplaner';

export interface DerivedRecord {
  id: string;
  category: DerivedCategory;
  title: string;
  at: string;             // ISO — where it sits in the chronological feed
  unit: string;
  /** Rendered as label/value rows when the record is expanded. */
  lines: Array<{ label: string; value: string }>;
  /** Set when the record comes out of a note that is not yet signed. */
  unsigned?: boolean;
}

interface Sources {
  patient: Patient;
  notes: JournalNote[];
  medications: Medication[];
  labPanels: LabPanel[];
  vaccinations: Vaccination[];
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

function noteUnit(note: JournalNote): string {
  return caretakerById(note.caretakerId)?.department ?? 'Okänd enhet';
}

function noteAuthor(note: JournalNote): string {
  const c = caretakerById(note.caretakerId);
  return c ? `${c.name} (${c.role})` : 'Okänd';
}

/** Diagnoser: every ICD-10 code a clinician accepted in one of the notes. */
function diagnoses({ notes }: Sources): DerivedRecord[] {
  const seen = new Map<string, DerivedRecord>();
  for (const note of notes) {
    for (const code of note.codes) {
      if (code.system !== 'ICD-10-SE' || !code.accepted) continue;
      // The earliest note that set the code is the diagnosis date.
      if (seen.has(code.code)) continue;
      seen.set(code.code, {
        id: `dx-${note.id}-${code.code}`,
        category: 'Diagnoser',
        title: `${code.label} (${code.code})`,
        at: note.createdAt,
        unit: noteUnit(note),
        unsigned: note.status !== 'signed',
        lines: [
          { label: 'Diagnoskod', value: `${code.code} (ICD-10-SE)` },
          { label: 'Ställd av', value: noteAuthor(note) },
          { label: 'Dokumenterad', value: fmtDate(note.createdAt) },
        ],
      });
    }
  }
  return [...seen.values()];
}

/** Läkemedel: current prescriptions, plus ATC codes accepted in notes. */
function medicationRecords({ medications, notes }: Sources): DerivedRecord[] {
  const fromPrescriptions = medications.map<DerivedRecord>((m) => ({
    id: `rx-${m.id}`,
    category: 'Läkemedel',
    title: `${m.name} ${m.strength}`,
    at: `${m.expires}T00:00:00.000Z`,
    unit: m.prescriber,
    lines: [
      { label: 'Dosering', value: `${m.form} – ${m.dosage}` },
      { label: 'Förskrivare', value: m.prescriber },
      { label: 'ATC-kod', value: m.atc },
      {
        label: 'Status',
        value:
          m.status === 'expired'
            ? `Utgånget ${fmtDate(m.expires)}`
            : m.status === 'renewal-requested'
              ? 'Förnyelse begärd'
              : `${m.refillsLeft} uttag kvar, giltigt till ${fmtDate(m.expires)}`,
      },
    ],
  }));

  const prescribed = new Set(medications.map((m) => m.atc));
  const fromNotes: DerivedRecord[] = [];
  for (const note of notes) {
    for (const code of note.codes) {
      if (code.system !== 'ATC' || !code.accepted || prescribed.has(code.code)) continue;
      prescribed.add(code.code);
      fromNotes.push({
        id: `atc-${note.id}-${code.code}`,
        category: 'Läkemedel',
        title: code.label,
        at: note.createdAt,
        unit: noteUnit(note),
        unsigned: note.status !== 'signed',
        lines: [
          { label: 'ATC-kod', value: code.code },
          { label: 'Dokumenterat i anteckning', value: fmtDate(note.createdAt) },
          { label: 'Av', value: noteAuthor(note) },
        ],
      });
    }
  }
  return [...fromPrescriptions, ...fromNotes];
}

function labRecords({ labPanels }: Sources): DerivedRecord[] {
  return labPanels.map<DerivedRecord>((p) => ({
    id: `lab-${p.id}`,
    category: 'Provsvar',
    title: p.name,
    at: p.takenAt,
    unit: p.orderedBy,
    lines:
      p.status === 'awaiting'
        ? [{ label: 'Status', value: 'Analys pågår – svar väntas' }]
        : [
            ...p.values.map((v) => ({
              label: v.analyte,
              value: `${v.value} ${v.unit} (referens ${v.refLo}–${v.refHi})${
                v.value < v.refLo ? ' ↓' : v.value > v.refHi ? ' ↑' : ''
              }`,
            })),
            ...(p.comment ? [{ label: 'Kommentar', value: p.comment }] : []),
          ],
  }));
}

function vaccinationRecords({ vaccinations }: Sources): DerivedRecord[] {
  return vaccinations.map<DerivedRecord>((v) => ({
    id: `vax-${v.id}`,
    category: 'Vaccinationer',
    title: `${v.disease} – ${v.dose}`,
    at: `${v.date}T00:00:00.000Z`,
    unit: v.site,
    lines: [
      { label: 'Vaccin', value: v.vaccine },
      { label: 'Given', value: fmtDate(`${v.date}T00:00:00.000Z`) },
      { label: 'Vaccinatör', value: v.site },
    ],
  }));
}

/** Alerts and the care plan describe the current state rather than an event,
 *  so they are stamped with the latest journal activity and float near the
 *  top of the feed — 1177 pins uppmärksamhetsinformation the same way. */
function currentState({ patient, notes }: Sources): DerivedRecord[] {
  const latest = notes[0]?.createdAt ?? new Date().toISOString();
  const out: DerivedRecord[] = [];

  if (patient.alerts.length > 0) {
    out.push({
      id: `alert-${patient.id}`,
      category: 'Uppmärksamhetsinformation',
      title: patient.alerts.join(' · '),
      at: latest,
      unit: patient.unit,
      lines: patient.alerts.map((a, i) => ({ label: `Varning ${i + 1}`, value: a })),
    });
  }

  out.push({
    id: `plan-${patient.id}`,
    category: 'Vårdplaner',
    title: 'Genomförandeplan',
    at: latest,
    unit: patient.unit,
    lines: [
      { label: 'Plan', value: patient.carePlan },
      { label: 'Ansvarig enhet', value: patient.unit },
    ],
  });

  return out;
}

/** Everything Journalen can show about one person, newest first. */
export function deriveRecords(sources: Sources): DerivedRecord[] {
  return [
    ...currentState(sources),
    ...diagnoses(sources),
    ...medicationRecords(sources),
    ...labRecords(sources),
    ...vaccinationRecords(sources),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

export function countByCategory(records: DerivedRecord[]): Map<DerivedCategory, number> {
  const counts = new Map<DerivedCategory, number>();
  for (const r of records) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  return counts;
}
