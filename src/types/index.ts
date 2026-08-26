/** Shared domain types. Kept free of any transport concerns so the mock
 *  repositories in `src/data` and a future HTTP/FHIR backend can both satisfy
 *  the interfaces in `src/services`. */

export interface Category {
  slug: string;
  title: string;
  intro: string;
  icon: string;
}

export interface Article {
  slug: string;
  title: string;
  category: string;      // Category.slug
  lead: string;
  body: string[];
  updated: string;       // ISO date
  region?: string;
  featured?: boolean;
}

export type CareType =
  | 'Vårdcentral'
  | 'Akutmottagning'
  | 'Jourmottagning'
  | 'Barnavårdscentral'
  | 'Folktandvård'
  | 'Hemtjänst';

export interface CareFacility {
  id: string;
  name: string;
  type: CareType;
  address: string;
  municipality: string;
  phone: string;
  openNow: boolean;
  hours: string;
  waitMinutes: number | null;
  eServices: boolean;
}

/* ------------------------------------------------------------------ *
 *  Journalföring – the domain the automation feature operates on
 * ------------------------------------------------------------------ */

export interface Patient {
  id: string;
  name: string;
  personnummer: string;   // masked in the UI
  birthYear: number;
  unit: string;           // e.g. "Hemtjänst Södermalm"
  carePlan: string;       // genomförandeplan summary
  alerts: string[];       // allergies, risks
}

/** Legitimation group. Drives which note templates a user may write and which
 *  sökord the engine looks for. */
export type Profession =
  | 'Undersköterska'
  | 'Sjuksköterska'
  | 'Läkare'
  | 'Psykolog'
  | 'Kurator'
  | 'Fysioterapeut';

/** A member of staff with journal access. Named `Caretaker` since the first
 *  version only covered omvårdnadspersonal; it now covers physicians too. */
export interface Caretaker {
  id: string;
  name: string;
  role: string;           // free-text title shown in the UI
  profession: Profession;
  hsaId: string;
  unit: string;
  department: string;     // e.g. "NSP-Avdelning 25"
}

/* ---------------- Templates ---------------- */

/** Note templates as they exist in the regional journal system. The set of
 *  sökord is a property of the template, not of the application. */
export type TemplateId =
  | 'omvardnad'           // Omvårdnadsanteckning – hemtjänst / kommunal vård
  | 'psyk-omvardnad'      // Omvårdnadsanteckning – psykiatrisk slutenvård
  | 'lakaranteckning'     // Läkaranteckning – mottagning / slutenvård
  | 'akutanteckning';     // Läkaranteckning – akut bedömning

/** A sökord that can hold text, optionally divided into named sub-sökord
 *  (as "Utförda åtgärder" is split into Stöd / Träning / Permission). */
export interface SokordSpec {
  /** Heading as it is printed in the journal. */
  name: string;
  /** Shown to the caretaker under the heading while editing. */
  help: string;
  /** Signing is blocked when a required sökord is empty. */
  required?: boolean;
  /** Named sub-headings. Text is classified into these, not just the parent. */
  children?: string[];
}

export interface NoteTemplate {
  id: TemplateId;
  /** Printed at the top of the note, e.g. "OMVÅRDNADSANTECKNING". */
  title: string;
  /** Short label for pickers and tables. */
  label: string;
  description: string;
  professions: Profession[];
  sokord: SokordSpec[];
}

/* ---------------- Sections ---------------- */

/** Text under one sub-heading of a sökord. */
export interface SubSection {
  name: string;
  text: string;
  confidence: number;
}

export interface JournalSection {
  /** Heading name — matches a `SokordSpec.name` in the note's template. */
  sokord: string;
  text: string;
  /** 0–1. How confident the extraction was; drives the review UI. */
  confidence: number;
  /** Present when the template gives this sökord sub-headings. */
  subsections?: SubSection[];
}

export interface CodeSuggestion {
  system: 'KVÅ' | 'ICD-10-SE' | 'ATC';
  code: string;
  label: string;
  confidence: number;
  accepted: boolean;
}

/* ---------------- Live conversation capture ---------------- */

/** Who was speaking. The browser gives no diarisation, so the clinician sets
 *  this — defaulting to the patient, since that is the side worth capturing. */
export type Speaker = 'patient' | 'clinician' | 'other';

/** One turn of the recorded conversation. */
export interface Utterance {
  id: string;
  at: string;             // ISO
  speaker: Speaker;
  text: string;
  /** False while the speech engine may still revise the text. */
  final: boolean;
}

export type NoteStatus = 'draft' | 'review' | 'signed';

export interface JournalNote {
  id: string;
  patientId: string;
  caretakerId: string;
  templateId: TemplateId;
  createdAt: string;      // ISO
  signedAt: string | null;
  status: NoteStatus;
  /** Raw dictation / free text the caretaker produced. */
  source: string;
  /** Present when the note came out of a recorded conversation. */
  utterances?: Utterance[];
  sections: JournalSection[];
  codes: CodeSuggestion[];
  /** Append-only audit trail — required for HSL journal compliance. */
  audit: AuditEntry[];
}

export interface AuditEntry {
  at: string;             // ISO
  actor: string;
  action: string;
}

/* ------------------------------------------------------------------ *
 *  Hälsotjänster – the e-services benchmarked against other national
 *  portals: repeat prescriptions after the NHS App, patient-visible
 *  lab results after sundhed.dk, secure messaging after MyChart.
 * ------------------------------------------------------------------ */

/** `renewal-requested` mirrors the NHS App, where an ordered repeat
 *  prescription stays visible as pending until the GP approves it. */
export type PrescriptionStatus = 'active' | 'renewal-requested' | 'expired';

export interface Medication {
  id: string;
  patientId: string;
  name: string;           // e.g. "Metoprolol Sandoz"
  strength: string;       // "50 mg"
  form: string;           // "tablett"
  dosage: string;         // free text, as printed on the label
  prescriber: string;
  atc: string;
  /** Uttag kvar på receptet. 0 is what makes "förnya" urgent. */
  refillsLeft: number;
  expires: string;        // ISO date
  status: PrescriptionStatus;
}

export type AppointmentKind = 'besok' | 'video' | 'telefon';
export type AppointmentStatus = 'booked' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  /** Denormalised name so the list needs no join against facilities. */
  facilityName: string;
  caregiver: string;
  reason: string;
  start: string;          // ISO
  durationMin: number;
  kind: AppointmentKind;
  status: AppointmentStatus;
}

export interface LabValue {
  analyte: string;        // "Hb"
  value: number;
  unit: string;
  /** Reference interval, shown to the patient the way sundhed.dk does. */
  refLo: number;
  refHi: number;
}

export interface LabPanel {
  id: string;
  patientId: string;
  name: string;           // "Blodstatus", "Elstatus + krea"
  takenAt: string;        // ISO
  orderedBy: string;
  /** `awaiting` renders as "svar väntas" – results release to the patient
   *  at the same time as to the clinician, the Danish model. */
  status: 'awaiting' | 'ready';
  comment?: string;
  values: LabValue[];
}

export interface HealthMessage {
  id: string;
  at: string;             // ISO
  from: 'patient' | 'care';
  author: string;
  text: string;
}

export interface MessageThread {
  id: string;
  patientId: string;
  subject: string;
  unit: string;           // the mottagning on the other end
  readByPatient: boolean;
  messages: HealthMessage[];
}

export interface Vaccination {
  id: string;
  patientId: string;
  vaccine: string;        // product, e.g. "Comirnaty"
  disease: string;        // "Covid-19"
  dose: string;           // "Dos 4"
  date: string;           // ISO date
  site: string;           // administering unit
}
