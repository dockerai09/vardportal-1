import type { Caretaker, NoteTemplate, Profession, SokordSpec, TemplateId } from '../types';

/* =========================================================================
 *  Note templates (mallar)
 *
 *  The set of sökord belongs to the template, not to the application. These
 *  mirror the templates the regional journal actually prints — an
 *  omvårdnadsanteckning from psykiatrisk slutenvård carries "Psykiskt status"
 *  and an "Utförda åtgärder" split into Stöd / Samtal / Träning / Permission,
 *  while a läkaranteckning carries Diagnos and Ordination instead.
 *
 *  Adding a template here is enough to make it selectable, structurable and
 *  signable — the engine and the UI both read this list.
 * ========================================================================= */

export const TEMPLATES: NoteTemplate[] = [
  {
    id: 'omvardnad',
    title: 'OMVÅRDNADSANTECKNING',
    label: 'Omvårdnadsanteckning',
    description: 'Hemtjänst och kommunal omvårdnad. Besök, insats och uppföljning.',
    professions: ['Undersköterska', 'Sjuksköterska', 'Fysioterapeut'],
    sokord: [
      { name: 'Kontaktorsak', help: 'Varför besöket ägde rum.', required: true },
      { name: 'Anamnes', help: 'Vad personen själv berättar.' },
      { name: 'Status', help: 'Observationer och mätvärden.' },
      { name: 'Bedömning', help: 'Din bedömning av tillståndet.' },
      { name: 'Åtgärd', help: 'Vad som utfördes.', required: true },
      { name: 'Planering', help: 'Vad som ska hända härnäst.' },
    ],
  },
  {
    id: 'psyk-omvardnad',
    title: 'OMVÅRDNADSANTECKNING',
    label: 'Omvårdnadsanteckning – psykiatri',
    description: 'Psykiatrisk slutenvård. Psykiskt status och utförda åtgärder per insatstyp.',
    professions: ['Undersköterska', 'Sjuksköterska', 'Psykolog', 'Kurator'],
    sokord: [
      { name: 'Kontaktorsak', help: 'Planerad kontakt, samtal eller händelse på avdelningen.', required: true },
      { name: 'Psykiskt status', help: 'Stämningsläge, tankeinnehåll, oro, suicidalitet.' },
      { name: 'Somatiskt status', help: 'Kroppsliga observationer och mätvärden.' },
      {
        name: 'Omvårdnadsstatus',
        help: 'Grundläggande behov under passet.',
        children: ['Sömn', 'Nutrition', 'Elimination', 'Aktivitet', 'Hygien'],
      },
      {
        name: 'Utförda åtgärder',
        help: 'Insatser under passet, uppdelade per typ.',
        required: true,
        children: ['Stöd', 'Samtal', 'Träning', 'Permission', 'Läkemedel'],
      },
      { name: 'Bedömning', help: 'Din bedömning av tillståndet.' },
      { name: 'Planering', help: 'Fortsatta insatser och uppföljning.' },
    ],
  },
  {
    id: 'lakaranteckning',
    title: 'LÄKARANTECKNING',
    label: 'Läkaranteckning',
    description: 'Mottagnings- och slutenvårdsbesök. Anamnes, status, diagnos och ordination.',
    professions: ['Läkare'],
    sokord: [
      { name: 'Kontaktorsak', help: 'Sökorsak i patientens egna ord.', required: true },
      { name: 'Anamnes', help: 'Sjukhistoria, aktuella besvär, hereditet, medicinering.', required: true },
      {
        name: 'Status',
        help: 'Undersökningsfynd per organsystem.',
        children: ['Allmäntillstånd', 'Hjärta och kärl', 'Lungor', 'Buk', 'Psykiskt', 'Neurologiskt'],
      },
      { name: 'Bedömning', help: 'Klinisk bedömning och differentialdiagnoser.', required: true },
      { name: 'Diagnos', help: 'Fastställd eller preliminär diagnos med ICD-kod.', required: true },
      { name: 'Ordination', help: 'Läkemedel, provtagning, remiss.' },
      { name: 'Plan', help: 'Uppföljning, återbesök, sjukskrivning.' },
    ],
  },
  {
    id: 'akutanteckning',
    title: 'LÄKARANTECKNING – AKUT',
    label: 'Akutanteckning',
    description: 'Akut bedömning. Vitalparametrar, riktat status och omedelbar åtgärd.',
    professions: ['Läkare', 'Sjuksköterska'],
    sokord: [
      { name: 'Kontaktorsak', help: 'Sökorsak och ankomstsätt.', required: true },
      { name: 'Anamnes', help: 'Förlopp, debut, tidigare sjukdomar, aktuella läkemedel.', required: true },
      {
        name: 'Status',
        help: 'Vitalparametrar först, därefter riktat status.',
        children: ['Vitalparametrar', 'Allmäntillstånd', 'Riktat status'],
      },
      { name: 'Bedömning', help: 'Bedömning och prioritering.', required: true },
      { name: 'Diagnos', help: 'Preliminär diagnos.' },
      { name: 'Åtgärd', help: 'Given behandling på plats.', required: true },
      { name: 'Plan', help: 'Inläggning, hemgång eller uppföljning.' },
    ],
  },
];

export const templateById = (id: TemplateId): NoteTemplate =>
  TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];

/** Templates a given profession is allowed to write. */
export const templatesFor = (profession: Profession): NoteTemplate[] =>
  TEMPLATES.filter((t) => t.professions.includes(profession));

/** Where a template is the norm. Profession alone is too coarse: a nurse on a
 *  psychiatric ward should not land on the hemtjänst template. */
const UNIT_HINTS: Array<{ id: TemplateId; pattern: RegExp }> = [
  { id: 'psyk-omvardnad', pattern: /psykiatri|\bNSP\b/i },
  { id: 'akutanteckning', pattern: /akut/i },
];

/** The template a user lands on by default when starting a new note. */
export function defaultTemplateFor(user: Pick<Caretaker, 'profession' | 'unit' | 'department'>): TemplateId {
  const allowed = templatesFor(user.profession);
  const where = `${user.unit} ${user.department}`;
  const hinted = UNIT_HINTS.find(
    (h) => h.pattern.test(where) && allowed.some((t) => t.id === h.id),
  );
  return hinted?.id ?? allowed[0]?.id ?? 'omvardnad';
}

/** Flat list of every heading in a template, parents and children alike.
 *  The classifier scores against exactly this list. */
export function headings(template: NoteTemplate): string[] {
  return template.sokord.flatMap((s) => [s.name, ...(s.children ?? [])]);
}

/* ------------------------------------------------------------------ *
 *  Clinical phase groups
 *
 *  A note is written in phases — why the contact happened, what was told
 *  and found, what was done, what comes next. Grouping the sökord by phase
 *  lets the editor show four labelled steps with progress instead of one
 *  long scroll of fields, without changing what the templates print.
 * ------------------------------------------------------------------ */

export interface SokordGroup {
  name: string;
  sokord: SokordSpec[];
}

const GROUP_ORDER = ['Kontakt', 'Berättelse och fynd', 'Insatser', 'Bedömning och plan'];

const GROUP_OF: Record<string, string> = {
  Kontaktorsak: 'Kontakt',
  Anamnes: 'Berättelse och fynd',
  Status: 'Berättelse och fynd',
  'Psykiskt status': 'Berättelse och fynd',
  'Somatiskt status': 'Berättelse och fynd',
  Omvårdnadsstatus: 'Berättelse och fynd',
  Åtgärd: 'Insatser',
  'Utförda åtgärder': 'Insatser',
  Ordination: 'Insatser',
  Bedömning: 'Bedömning och plan',
  Diagnos: 'Bedömning och plan',
  Planering: 'Bedömning och plan',
  Plan: 'Bedömning och plan',
};

/** A template's sökord bucketed into phases, in phase order, keeping the
 *  template's own order within each group. */
export function groupedSokord(template: NoteTemplate): SokordGroup[] {
  return GROUP_ORDER.map((name) => ({
    name,
    sokord: template.sokord.filter((s) => (GROUP_OF[s.name] ?? 'Bedömning och plan') === name),
  })).filter((g) => g.sokord.length > 0);
}
