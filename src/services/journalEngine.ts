import type {
  CodeSuggestion,
  JournalSection,
  NoteTemplate,
  Speaker,
  SubSection,
  TemplateId,
  Utterance,
} from '../types';
import { headings, templateById } from '../data/templates';

/* =========================================================================
 *  Journalautomatisering – structuring engine
 *
 *  Turns free text, or a recorded patient conversation, into a journal note
 *  structured by the sökord of a template, proposes KVÅ / ICD-10-SE / ATC
 *  codes, and runs quality checks before signing.
 *
 *  Two things vary and the engine reads both:
 *    • the template  – which sökord exist, which are required, which nest
 *    • the speaker   – what the patient says is anamnes; what the clinician
 *                      says is status, åtgärd or ordination
 *
 *  This implementation is deterministic and runs entirely client-side so the
 *  UI is usable without a backend. Swap `structureNote` / `structureConversation`
 *  for an LLM/NLP call behind the same signature when a backend is available —
 *  nothing else in the app reaches past this module.
 * ========================================================================= */

interface Cue {
  /** Heading name, matching a SokordSpec.name or one of its children. */
  heading: string;
  /** Weight added when the pattern matches a sentence. */
  weight: number;
  pattern: RegExp;
}

/** Cue phrases as staff actually dictate them, not textbook Swedish.
 *  Headings that no active template declares are simply never scored. */
const CUES: Cue[] = [
  /* ---------- shared: why the contact happened ---------- */
  { heading: 'Kontaktorsak', weight: 3, pattern: /\b(planerat|planerad(e)?|enligt (genomförandeplan|schema|ordination)|rutinbesök|morgonbesök|kvällsbesök|lunchbesök|nattillsyn|hembesök|larm|trygghetslarm|söker (för|på grund av)|inkommer|remitterad|återbesök|nybesök)\b/i },
  { heading: 'Kontaktorsak', weight: 3, pattern: /\b(morgonpass|dagpass|eftermiddagspass|kvällspass|nattpass|passet|arbetspass)(et)?\b/i },
  { heading: 'Kontaktorsak', weight: 2, pattern: /\b(besök|tillsyn|insats|mottagning|kommer hit|ronden|dagens samtal)\b/i },

  /* ---------- shared: what the person reports ---------- */
  { heading: 'Anamnes', weight: 3, pattern: /\b(uppger|uppgav|berättar|berättade|säger|sa att|klagar|klagade|beskriver|beskrev|känner sig|kände sig|upplever|upplevde|har haft|önskar|vill inte|nekar|förnekar)\b/i },
  { heading: 'Anamnes', weight: 2, pattern: /\b(sovit|sover|aptit|smärta|ont|illamående|orolig|nedstämd|trött|debuterade|sedan (i går|några dagar|en vecka)|tidigare frisk|hereditet|medicinerar)\b/i },

  /* ---------- omvårdnad: observed / measured ---------- */
  { heading: 'Status', weight: 4, pattern: /\b(\d+[,.]\d+|\d+)\s*(mmol\/l|mmhg|°c|grader|kg|ml|slag\/min|%)\b/i },
  { heading: 'Status', weight: 3, pattern: /\b(mätte|mätt|kontrollerade|blodtryck|puls|temp(eratur)?|saturation|blodsocker|p-glukos|vikt|andningsfrekvens|såret ser|huden är|observerade|palperas|auskulteras|inspektion)\b/i },
  { heading: 'Status', weight: 2, pattern: /\b(vaken|orienterad|klar|pigg|blek|svullen|rodnad|feberfri|ingen (yrsel|feber|smärta))\b/i },

  /* ---------- läkarstatus per organsystem ---------- */
  { heading: 'Vitalparametrar', weight: 5, pattern: /\b(bt|blodtryck|puls|saturation|sat|andningsfrekvens|af|temp(eratur)?|news|rls)\b\s*:?\s*\d|(\d+\/\d+\s*mmhg)/i },
  { heading: 'Allmäntillstånd', weight: 4, pattern: /\b(gott och opåverkat|opåverkad|allmäntillstånd|at gott|cirkulatoriskt stabil|afebril|blek och kallsvettig|påverkad)\b/i },
  { heading: 'Hjärta och kärl', weight: 5, pattern: /\b(hjärt(a|ljud|frekvens)|regelbunden rytm|inga biljud|blåsljud|perifera pulsar|halsvenstas|benödem)\b/i },
  { heading: 'Lungor', weight: 5, pattern: /\b(lungor|andningsljud|vesikulära|ronki|rassel|dämpning|auskultation av lungor)\b/i },
  { heading: 'Buk', weight: 5, pattern: /\b(buk(en)?|mjuk och oöm|palpationsöm|tarmljud|resistens|défense|lever|mjälte)\b/i },
  { heading: 'Neurologiskt', weight: 5, pattern: /\b(neurologisk|pupill(er|reaktion)|kranialnerv|reflexer|babinski|kraft i|sensibilitet|romberg|finger-näs)\b/i },
  { heading: 'Riktat status', weight: 3, pattern: /\b(riktat status|lokalstatus|inspekteras|palperas ömhet|rörelseomfång|status över)\b/i },

  /* ---------- psykiskt status ---------- */
  { heading: 'Psykiskt status', weight: 5, pattern: /\b(stämningsläge|affekt|formellt (klar|adekvat)|psykotiska symtom|hallucinationer|vanföreställningar|suicidtankar|suicidal|självmordstankar|dödstankar|ångestnivå|tankeinnehåll|kontaktbar|tårig|nedstämd|hopplöshet)\b/i },
  { heading: 'Psykiskt', weight: 5, pattern: /\b(stämningsläge|affekt|psykotiska symtom|suicidtankar|suicidal|ångestnivå|tankeinnehåll)\b/i },
  { heading: 'Psykiskt status', weight: 3, pattern: /\b(orolig|ångest|nedstämd|sover dåligt|initiativlös|rastlös|irriterad|gråter|grät)\b/i },
  { heading: 'Somatiskt status', weight: 4, pattern: /\b(somatiskt|kroppsligt|illamående|yrsel|dåsig|drogpåverkad|puls|blodtryck|vikt|feber)\b/i },

  /* ---------- omvårdnadsstatus: grundläggande behov ---------- */
  { heading: 'Sömn', weight: 6, pattern: /\b(sov(er|it|de)?|sömn(en|kvalitet)?|vaknade|somnade|orolig natt|natten|insomning|väckt(es)?)\b/i },
  { heading: 'Nutrition', weight: 5, pattern: /\b(åt|ätit|aptit|måltid(en)?|frukost|lunch|middag|mellanmål|matintag|näringsdryck|vätskeintag)\b/i },
  { heading: 'Nutrition', weight: 2, pattern: /\b(drack|dryck|drickat)\b/i },
  { heading: 'Elimination', weight: 5, pattern: /\b(avföring|urin|miktion|toalett|förstoppning|diarré|kissat|blöja)\b/i },
  { heading: 'Aktivitet', weight: 4, pattern: /\b(uppe (i dag|på dagen)|rörlighet|förflyttning|sängliggande|deltog i|var uppegående|vilade)\b/i },
  { heading: 'Hygien', weight: 5, pattern: /\b(dusch(ade|at)?|hygien|tvättade sig|munvård|tandborstning|bytte kläder)\b/i },

  /* ---------- shared: assessment ---------- */
  { heading: 'Bedömning', weight: 4, pattern: /\b(bedömer|bedömning|bedömde|tolkar|verkar|förefaller|tyder på|misstänker|sannolikt|troligen|stabilt allmäntillstånd|opåverkad|försämrad|förbättrad|differentialdiagnos|inga tecken till)\b/i },

  /* ---------- läkare: diagnosis and orders ---------- */
  { heading: 'Diagnos', weight: 5, pattern: /\b([A-TV-Z]\d{2}(\.\d)?)\b|\b(diagnos(en)?|diagnostiseras|sätter diagnosen|preliminär diagnos)\b/i },
  { heading: 'Ordination', weight: 5, pattern: /\b(ordinerar|ordination|sätter in|sätter ut|förskriver|recept|dosjustering|trappar (upp|ned)|provtagning bestäl|remiss(erar)?|röntgen|ekg|odling)\b/i },
  { heading: 'Ordination', weight: 3, pattern: /\b\d+\s*(mg|mikrogram|g|ml|ie|enheter)\b/i },

  /* ---------- omvårdnad: what was done ---------- */
  { heading: 'Åtgärd', weight: 4, pattern: /\b(hjälpte|assisterade|assisterat|gav|givit|utförde|utfört|administrerade|duschade|tvättade|bäddade|lade om|omläggning|matade|serverade|följde med|påminde|larmade|kontaktade|ringde)\b/i },
  { heading: 'Åtgärd', weight: 3, pattern: /\b(dusch|påklädning|hygien|läkemedel|dosett|insulin|förband|kompressionsstrumpor|vändning|förflyttning|måltid|inköp)\b/i },

  /* ---------- psykiatri: åtgärder per insatstyp ---------- */
  { heading: 'Stöd', weight: 5, pattern: /\b(stöd(jande|samtal|kontakt)?|stöttade|lugnande|närvaro|satt hos|fanns till hands|trygghetsskapande|avledning)\b/i },
  { heading: 'Samtal', weight: 5, pattern: /\b(samtal(ade|et)?|pratade|resonerade|motiverande samtal|genomgång av|informerade om|dagens samtal|ett samtal om)\b/i },
  { heading: 'Träning', weight: 6, pattern: /\b(träning|tränade|gruppaktivitet|promenad|fysisk aktivitet|adl-träning|färdighetsträning|avslappning)\b/i },
  { heading: 'Träning', weight: 3, pattern: /\b(aktivitet|deltog i|var med på)\b/i },
  { heading: 'Permission', weight: 6, pattern: /\b(permission|utevistelse|lämnade avdelningen|ut på sjukhusområdet|hempermission|följde med ut|återkom till avdelningen)\b/i },
  { heading: 'Läkemedel', weight: 5, pattern: /\b(delade ut|administrerade|gav (sitt|sina)|given enligt|gavs enligt|stående ordination|läkemedel givet)\b/i },
  { heading: 'Läkemedel', weight: 3, pattern: /\b(läkemedel|medicin(en|er)?|tablett(er)?|injektion|sömnmedel|vid behov)\b/i },
  { heading: 'Utförda åtgärder', weight: 2, pattern: /\b(utförde|genomförde|åtgärd|insats)\b/i },

  /* ---------- shared: what happens next ---------- */
  { heading: 'Planering', weight: 4, pattern: /\b(planerar|planeras|planering|följ(a|s)? upp|uppföljning|nästa besök|imorgon|i morgon|kommande|ska (kontakta|boka|följa)|bör|rekommenderar|fortsatt|observera(s|r)?|återkoppla)\b/i },
  { heading: 'Plan', weight: 4, pattern: /\b(planerar|plan(en)?|återbesök|uppföljning|remiss skickas|sjukskrivning|sjukskrivs|hemgång|inläggning|kontrollera om|åter vid behov|nytt prov om)\b/i },
];

/** Speaker priors. The patient describing themself is anamnes; the clinician
 *  speaking aloud is status, åtgärd or ordination. Applied as a small nudge,
 *  never enough to override an explicit cue. */
const SPEAKER_PRIOR: Record<Speaker, Record<string, number>> = {
  patient: {
    Anamnes: 2.2,
    Kontaktorsak: 1.2,
    'Psykiskt status': 1.4,
    'Somatiskt status': 1.0,
    // Åtgärder and ordinationer are things staff do. Filing a patient's own
    // account under them would claim in the journal that care was given.
    Åtgärd: -2.2,
    'Utförda åtgärder': -2.2,
    Stöd: -2.2,
    Samtal: -1.8,
    Träning: -1.2,
    Permission: -1.2,
    Läkemedel: -2.2,
    Ordination: -2.4,
    Diagnos: -2.0,
    Bedömning: -1.6,
  },
  clinician: {
    Status: 1.2,
    'Psykiskt status': 0.8,
    'Somatiskt status': 0.8,
    Bedömning: 1.4,
    Diagnos: 1.2,
    Ordination: 1.4,
    Åtgärd: 1.2,
    'Utförda åtgärder': 0.8,
    Planering: 1.0,
    Plan: 1.0,
  },
  other: {},
};

/** Free-text fragment → suggested code. Ordered; all matches are proposed. */
const CODE_RULES: Array<{ system: CodeSuggestion['system']; code: string; label: string; base: number; pattern: RegExp }> = [
  /* omvårdnad */
  { system: 'KVÅ', code: 'AV025', label: 'Hjälp vid personlig hygien', base: 0.9, pattern: /\b(dusch|duschade|hygien|tvättade|tandborstning|påklädning|avklädning)\b/i },
  { system: 'KVÅ', code: 'DT016', label: 'Läkemedelsadministrering', base: 0.9, pattern: /\b(läkemedel|medicin(er)?|dosett|insulin|tablett(er)?|droppar|salva|delade ut)\b/i },
  { system: 'KVÅ', code: 'AV060', label: 'Blodsockerkontroll', base: 0.93, pattern: /\b(blodsocker|p-glukos|glukosmätning)\b/i },
  { system: 'KVÅ', code: 'AV051', label: 'Blodtrycksmätning', base: 0.92, pattern: /\b(blodtryck|mmhg)\b/i },
  { system: 'KVÅ', code: 'QV003', label: 'Gångträning', base: 0.75, pattern: /\b(promenad|gångträning|gick en|gå ut|trapp(a|hus)träning)\b/i },
  { system: 'KVÅ', code: 'DQ012', label: 'Såromläggning', base: 0.88, pattern: /\b(omläggning|lade om|förband|sår(et|vård)?)\b/i },
  { system: 'KVÅ', code: 'AV020', label: 'Hjälp vid måltid', base: 0.85, pattern: /\b(matade|måltid|serverade|frukost|lunch|middag|äta)\b/i },
  { system: 'KVÅ', code: 'QD010', label: 'Trycksårsprofylax', base: 0.86, pattern: /\b(vändning|vändschema|trycksår|lägesändring|avlastning)\b/i },

  /* psykiatri */
  { system: 'KVÅ', code: 'AU118', label: 'Stödjande samtal', base: 0.87, pattern: /\b(stödsamtal|stödjande samtal|samtalade|stöttade|samtal med patienten)\b/i },
  { system: 'KVÅ', code: 'AU124', label: 'Motiverande samtal', base: 0.72, pattern: /\b(motiverande samtal|motivation(sarbete)?|motiverade)\b/i },
  { system: 'KVÅ', code: 'DU029', label: 'Strukturerad suicidriskbedömning', base: 0.84, pattern: /\b(suicid(risk|tankar|al)|självmord(stankar)?|ta sitt liv|dödstankar)\b/i },
  { system: 'KVÅ', code: 'QX003', label: 'Permission från vårdavdelning', base: 0.88, pattern: /\b(permission|utevistelse|hempermission|lämnade avdelningen)\b/i },
  { system: 'KVÅ', code: 'AU056', label: 'Psykiatrisk omvårdnad, kontinuerlig tillsyn', base: 0.7, pattern: /\b(tillsyn|extravak|kontinuerlig observation|satt hos)\b/i },

  /* läkare – åtgärder */
  { system: 'KVÅ', code: 'XS007', label: 'Utfärdande av recept', base: 0.86, pattern: /\b(recept|förskriver|förskrivning|skriver ut)\b/i },
  { system: 'KVÅ', code: 'XS100', label: 'Läkemedelsgenomgång', base: 0.8, pattern: /\b(läkemedelsgenomgång|går igenom (läkemedel|medicinlistan)|medicinlista)\b/i },
  { system: 'KVÅ', code: 'ZV020', label: 'Remittering', base: 0.85, pattern: /\b(remiss|remitterar|remitteras)\b/i },
  { system: 'KVÅ', code: 'AV028', label: 'Provtagning', base: 0.82, pattern: /\b(provtagning|tar prover|blodprov|crp|odling)\b/i },

  /* diagnoser */
  { system: 'ICD-10-SE', code: 'E16.2', label: 'Hypoglykemi, ospecificerad', base: 0.6, pattern: /\b(hypoglykemi|lågt blodsocker|känd(e)? sig skakig)\b/i },
  { system: 'ICD-10-SE', code: 'R52.9', label: 'Smärta, ospecificerad', base: 0.55, pattern: /\b(smärta|ont i|värk)\b/i },
  { system: 'ICD-10-SE', code: 'W19', label: 'Fall, ospecificerat', base: 0.7, pattern: /\b(fall|ramlade|föll|snubblade)\b/i },
  { system: 'ICD-10-SE', code: 'F32.9', label: 'Depressiv episod, ospecificerad', base: 0.66, pattern: /\b(depress(ion|iv)|nedstämd|hopplöshet|initiativlös)\b/i },
  { system: 'ICD-10-SE', code: 'F41.9', label: 'Ångesttillstånd, ospecificerat', base: 0.64, pattern: /\b(ångest|panikattack|starkt orolig)\b/i },
  { system: 'ICD-10-SE', code: 'R45.8', label: 'Andra symtom som har samband med känsloläget', base: 0.58, pattern: /\b(suicidtankar|självmordstankar|dödstankar)\b/i },
  { system: 'ICD-10-SE', code: 'I10.9', label: 'Essentiell hypertoni', base: 0.62, pattern: /\b(hypertoni|högt blodtryck)\b/i },
  { system: 'ICD-10-SE', code: 'J06.9', label: 'Akut övre luftvägsinfektion, ospecificerad', base: 0.6, pattern: /\b(förkyl(d|ning)|halsont|snuva|hosta sedan)\b/i },
  { system: 'ICD-10-SE', code: 'M54.5', label: 'Lumbago', base: 0.6, pattern: /\b(ryggsmärta|ländrygg|lumbago|ont i ryggen)\b/i },
  { system: 'ICD-10-SE', code: 'E11.9', label: 'Diabetes mellitus typ 2', base: 0.72, pattern: /\b(diabetes typ 2|typ 2-diabetes|diabetiker)\b/i },

  /* läkemedel som nämns i ordination */
  { system: 'ATC', code: 'N02BE01', label: 'Paracetamol', base: 0.83, pattern: /\b(paracetamol|alvedon|panodil)\b/i },
  { system: 'ATC', code: 'A10BA02', label: 'Metformin', base: 0.85, pattern: /\bmetformin\b/i },
  { system: 'ATC', code: 'N06AB06', label: 'Sertralin', base: 0.85, pattern: /\b(sertralin|zoloft)\b/i },
  { system: 'ATC', code: 'N05CF01', label: 'Zopiklon', base: 0.83, pattern: /\b(zopiklon|imovane)\b/i },
  { system: 'ATC', code: 'C09AA02', label: 'Enalapril', base: 0.83, pattern: /\benalapril\b/i },
  { system: 'ATC', code: 'J01CA04', label: 'Amoxicillin', base: 0.83, pattern: /\b(amoxicillin|amimox)\b/i },
];

export interface QualityWarning {
  level: 'error' | 'warning' | 'info';
  message: string;
  hint?: string;
}

export interface StructureResult {
  sections: JournalSection[];
  codes: CodeSuggestion[];
  warnings: QualityWarning[];
}

/** Split on sentence boundaries while keeping decimal numbers intact. */
function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function scoreSentence(sentence: string, targets: string[]): Record<string, number> {
  const scores = Object.fromEntries(targets.map((k) => [k, 0])) as Record<string, number>;
  for (const cue of CUES) {
    if (!(cue.heading in scores)) continue;
    if (cue.pattern.test(sentence)) scores[cue.heading] += cue.weight;
  }
  return scores;
}

interface Classified {
  heading: string;
  confidence: number;
}

/** Social turns — "Hej", "Tack så mycket", "Varsågod" — carry no cue and are
 *  too short to be clinical content. Ambient capture picks up plenty of them. */
const PLEASANTRY = /^(tack\b|varsågod|ingen orsak|det var så lite|vi ses|ha det (så )?bra|hej då|trevligt att|så gärna|ursäkta|förlåt att)/i;

function isSmallTalk(sentence: string, bestScore: number): boolean {
  if (bestScore > 0) return false;
  const words = sentence.trim().split(/\s+/).filter(Boolean).length;
  return words < 5 || PLEASANTRY.test(sentence.trim());
}

/** A greeting in front of a sentence that does carry content: the sentence
 *  stays, the greeting does not. "Hej Amir, det här är vårt samtal" → "Det här
 *  är vårt samtal". */
const GREETING = /^(hej(san)?|god\s+(morgon|middag|kväll|dag)|tjena|välkommen|hallå)\b[^,.!?]*[,:]\s*/i;

function stripGreeting(sentence: string): string {
  const stripped = sentence.replace(GREETING, '');
  if (stripped === sentence || !stripped.trim()) return sentence;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

function classify(
  sentence: string,
  index: number,
  total: number,
  targets: string[],
  speaker: Speaker,
): Classified & { dropped?: boolean } {
  const scores = scoreSentence(sentence, targets);

  // Positional prior: dictation and conversation both tend to run in sökord
  // order — reason for contact first, plan last.
  const position = total > 1 ? index / (total - 1) : 0;
  const priorFor = (heading: string) => {
    const ideal = targets.length > 1 ? targets.indexOf(heading) / (targets.length - 1) : 0;
    return 1 - Math.abs(position - ideal); // 0–1
  };

  const speakerPrior = SPEAKER_PRIOR[speaker] ?? {};

  const ranked = targets
    .map((heading) => ({
      heading,
      score: scores[heading],
      total: scores[heading] + priorFor(heading) * 1.5 + (speakerPrior[heading] ?? 0),
    }))
    .sort((a, b) => b.total - a.total);

  const best = ranked[0];
  const runnerUp = ranked[1];
  const margin = best.total - (runnerUp?.total ?? 0);

  if (isSmallTalk(sentence, best.score)) return { heading: best.heading, confidence: 0, dropped: true };

  // Confidence: strong cue match and a clear margin over the runner-up.
  const cueStrength = Math.min(best.score / 6, 1);
  const separation = Math.min(margin / 3, 1);
  const confidence = Math.round((0.35 + 0.4 * cueStrength + 0.25 * separation) * 100) / 100;

  return { heading: best.heading, confidence: Math.min(confidence, 0.98) };
}

function suggestCodes(text: string): CodeSuggestion[] {
  const found = new Map<string, CodeSuggestion>();
  for (const rule of CODE_RULES) {
    if (!rule.pattern.test(text)) continue;
    const key = `${rule.system}:${rule.code}`;
    if (found.has(key)) continue;
    found.set(key, {
      system: rule.system,
      code: rule.code,
      label: rule.label,
      confidence: rule.base,
      // Only high-confidence suggestions are pre-accepted; the rest need a human.
      accepted: rule.base >= 0.8,
    });
  }
  return [...found.values()].sort((a, b) => b.confidence - a.confidence);
}

// "sovit bra" / "mår bra" are legitimate patient-reported states, so the vague
// check ignores a qualifier that follows a reporting verb.
const VAGUE = /(?<!\b(sovit|mått|mår|känns|smakar|fungerar|går)\s)\b(bra|fint|som vanligt|okej|inget särskilt|allt väl|normalt)\b/i;
const VALUE_JUDGEMENT = /\b(besvärlig|jobbig|krävande|gnällig|omöjlig|trevlig|snäll|duktig)\b/i;
const ICD_CODE = /\b[A-TV-Z]\d{2}(\.\d)?\b/;

/** Text of a sökord including everything under its sub-headings. */
function fullText(section: JournalSection): string {
  return [section.text, ...(section.subsections ?? []).map((s) => s.text)].join(' ').trim();
}

export function runQualityChecks(
  sections: JournalSection[],
  source: string,
  templateId: TemplateId = 'omvardnad',
): QualityWarning[] {
  const template = templateById(templateId);
  const warnings: QualityWarning[] = [];
  const byName = new Map(sections.map((s) => [s.sokord, s]));
  const filled = (name: string) => Boolean(fullText(byName.get(name) ?? { sokord: name, text: '', confidence: 0 }));

  for (const spec of template.sokord) {
    if (spec.required && !filled(spec.name)) {
      warnings.push({
        level: 'error',
        message: `Sökordet "${spec.name}" saknas.`,
        hint: 'Anteckningen kan inte signeras utan detta sökord.',
      });
    } else if (!spec.required && !filled(spec.name)) {
      warnings.push({
        level: 'warning',
        message: `Sökordet "${spec.name}" är tomt.`,
        hint: 'Fyll i om det är relevant för kontakten.',
      });
    }
  }

  const low = sections.filter((s) => fullText(s) && s.confidence < 0.6);
  if (low.length) {
    warnings.push({
      level: 'warning',
      message: `${low.length} avsnitt har låg träffsäkerhet (${low.map((s) => s.sokord).join(', ')}).`,
      hint: 'Läs igenom och justera texten innan du signerar.',
    });
  }

  if (VAGUE.test(source)) {
    warnings.push({ level: 'info', message: 'Texten innehåller vaga formuleringar, t.ex. "bra" eller "som vanligt".', hint: 'Beskriv observationen konkret.' });
  }

  if (VALUE_JUDGEMENT.test(source)) {
    warnings.push({ level: 'warning', message: 'Texten innehåller värderande ord om personen.', hint: 'Journalen ska beskriva observationer, inte omdömen.' });
  }

  // A measurement named without its value is the most common omission.
  for (const name of ['Status', 'Somatiskt status', 'Vitalparametrar']) {
    const section = byName.get(name);
    const text = section ? fullText(section) : '';
    if (text && /\b(blodsocker|blodtryck|temp|puls|saturation)\b/i.test(text) && !/\d/.test(text)) {
      warnings.push({ level: 'warning', message: `Mätvärde nämns i ${name} men inget värde är angivet.`, hint: 'Ange värde och enhet, t.ex. "P-glukos 6,8 mmol/L".' });
    }
  }

  const diagnos = byName.get('Diagnos');
  if (diagnos && fullText(diagnos) && !ICD_CODE.test(fullText(diagnos))) {
    warnings.push({ level: 'warning', message: 'Diagnos saknar ICD-10-kod.', hint: 'Bekräfta en föreslagen kod eller skriv koden i texten.' });
  }

  const ordination = byName.get('Ordination');
  if (ordination && /\b(ordinerar|sätter in|förskriver)\b/i.test(fullText(ordination)) && !/\d+\s*(mg|mikrogram|g|ml|ie|enheter)/i.test(fullText(ordination))) {
    warnings.push({ level: 'warning', message: 'Ordination saknar dos.', hint: 'Ange styrka, dos och behandlingstid.' });
  }

  // Suicidality mentioned anywhere obliges a documented assessment.
  if (/\b(suicid|självmord|ta sitt liv|dödstankar)\b/i.test(source) && !/\b(suicidriskbedömning|bedöm(er|d|ning) av suicidrisk|ingen akut suicidrisk|akut suicidrisk)\b/i.test(source)) {
    warnings.push({
      level: 'warning',
      message: 'Suicidalitet nämns utan dokumenterad riskbedömning.',
      hint: 'Dokumentera bedömd suicidrisk och vidtagna åtgärder.',
    });
  }

  if (source.trim().split(/\s+/).filter(Boolean).length < 12) {
    warnings.push({ level: 'info', message: 'Underlaget är kort.', hint: 'Kontrollera att allt som utfördes finns med.' });
  }

  return warnings;
}

/** Build the empty section skeleton a template describes. */
export function emptySections(template: NoteTemplate): JournalSection[] {
  return template.sokord.map<JournalSection>((spec) => ({
    sokord: spec.name,
    text: '',
    confidence: 0,
    ...(spec.children ? { subsections: spec.children.map((name) => ({ name, text: '', confidence: 0 })) } : {}),
  }));
}

/* -------------------------------------------------------------------------
 *  First person → third person
 *
 *  Ambient capture records the patient saying "jag sov dåligt". A journal note
 *  is written about the patient, not by them, so what lands under a sökord is
 *  rewritten to "patienten sov dåligt". Only text attributed to the patient is
 *  touched, and only on its way into the note — the transcript keeps the exact
 *  words, which is what makes the note auditable against what was said.
 * ----------------------------------------------------------------------- */

/** Verbs whose object is genuinely reflexive: "känner mig" → "känner sig". */
const REFLEXIVE = /\b(känner|kände|oroar|oroade|mår|mådde|lägger|lade|klär|klädde|tvättar|tvättade|rör|rörde|koncentrerar|koncentrerade|skäms|skämdes|ångrar|ångrade|anstränger|ansträngde|vilar|vilade)\s+mig\b/gi;

function capitalise(word: string, like: string): string {
  return /^[A-ZÅÄÖ]/.test(like) ? word[0].toUpperCase() + word.slice(1) : word;
}

export function toThirdPerson(text: string): string {
  let out = text;

  // Reflexive objects first, so the generic "mig" rule cannot claim them.
  out = out.replace(REFLEXIVE, (_m, verb: string) => `${verb} sig`);

  // Subject and object pronouns.
  out = out.replace(/\bjag\b/gi, (m) => capitalise('patienten', m));
  out = out.replace(/\bmig\b/gi, (m) => capitalise('patienten', m));

  // Possessives are reflexive once the subject is "patienten" — except in
  // subject position, where they need a genitive instead.
  out = out.replace(/(^|[.!?]\s+)(Min|Mitt|Mina)\b/g, (_m, lead: string, word: string) => {
    const genitive = word === 'Mina' ? 'Patientens' : 'Patientens';
    return `${lead}${genitive}`;
  });
  out = out.replace(/\bmin\b/gi, (m) => capitalise('sin', m));
  out = out.replace(/\bmitt\b/gi, (m) => capitalise('sitt', m));
  out = out.replace(/\bmina\b/gi, (m) => capitalise('sina', m));

  // "vi" in a consultation is the clinician and the patient together.
  out = out.replace(/(^|[.!?]\s+)Vi\b/g, (_m, lead: string) => `${lead}Patienten och personalen`);

  return out;
}

/* -------------------------------------------------------------------------
 *  Who just spoke
 *
 *  Making the caretaker press a button before every turn is the single most
 *  intrusive thing about ambient capture — it pulls attention away from the
 *  person in front of them. Swedish gives strong signals about which side of
 *  the conversation a sentence came from, so the speaker is inferred and only
 *  needs correcting when the guess is weak.
 * ----------------------------------------------------------------------- */

const CLINICIAN_MARKERS: Array<[RegExp, number]> = [
  // Referring to the patient in the third person is conclusive.
  [/\b(patienten|patientens|pat\.)\b/i, 6],
  [/\b(bedömer|bedömning|ordinerar|ordination|förskriver|remitterar|remiss)\b/i, 4],
  [/\bsätter (in|ut)\b/i, 4],
  [/\b(administrerade|delade ut|assisterade|utförde|kontrollerade|mätte|noterade|observerade|gavs)\b/i, 4],
  [/\b\d+\s*(mmhg|mmol\/l|mg|ml|grader|°c|slag\/min|%)\b/i, 4],
  [/\b\d+\/\d+\b/, 3],
  [/\b(blodtryck(et)?|puls(en)?|temp(eratur)?|saturation|blodsocker(et)?|p-glukos|andningsfrekvens)\b/i, 3],
  [/\b\d{2,3}\s*över\s*\d{2,3}\b/i, 4],
  [/\b(enligt (ordination|schema|genomförandeplan)|stående ordination)\b/i, 4],
  // Speaking to the patient, or narrating what the two of them did.
  [/\b(hur mår du|hur känns|kan du berätta|hur har du|vill du berätta)\b/i, 5],
  [/\bvi (hade|har|gick|går|planerar|pratade|tar|tittar|börjar)\b/i, 3],
  [/\bjag (bedömer|ordinerar|noterar|observerar|kontrollerar|mäter|ska titta|sätter)\b/i, 5],
  [/\b(han|hon|hen)\b/i, 2],
];

const PATIENT_MARKERS: Array<[RegExp, number]> = [
  // First person plus an experiencing verb: the patient describing themself.
  [/\bjag (känner|kände|har|hade|sov|sover|är|var|mår|mådde|orkar|orkade|klarar|klarade|vill|ville|tycker|tyckte|blir|blev|brukar|åt|äter|drack|dricker|tänker)\b/i, 5],
  [/\b(mig|min|mitt|mina)\b/i, 3],
  [/\b(det gör ont|ont i|värker|känns konstigt|jag orkar inte)\b/i, 3],
  [/\bjag\b/i, 1],
];

export interface SpeakerGuess {
  speaker: Speaker;
  /** False when the sentence gave little to go on — flag it for a quick check. */
  confident: boolean;
}

function score(text: string, markers: Array<[RegExp, number]>): number {
  return markers.reduce((sum, [pattern, weight]) => (pattern.test(text) ? sum + weight : sum), 0);
}

export function guessSpeaker(text: string): SpeakerGuess {
  const clinician = score(text, CLINICIAN_MARKERS);
  const patient = score(text, PATIENT_MARKERS);

  // Nothing to go on: leave it unattributed rather than guess. 'other' carries
  // no prior, so the sentence is classified on its own cues alone.
  if (clinician === 0 && patient === 0) return { speaker: 'other', confident: false };

  const confident = Math.abs(clinician - patient) >= 3;
  return { speaker: clinician >= patient ? 'clinician' : 'patient', confident };
}

/* -------------------------------------------------------------------------
 *  Measurements
 *
 *  Speech gives "blodtryck 148 över 92" and "sex komma åtta". A journal wants
 *  "148/92 mmHg" and "6,8". Quality checks already refuse a measurement with
 *  no value, so this is what stops that warning firing on a value that was
 *  spoken perfectly clearly.
 * ----------------------------------------------------------------------- */

const DIGITS: Record<string, string> = {
  noll: '0', en: '1', ett: '1', två: '2', tre: '3', fyra: '4',
  fem: '5', sex: '6', sju: '7', åtta: '8', nio: '9', tio: '10',
};

export function normaliseMeasurements(text: string): string {
  let out = text;

  // "sex komma åtta" / "6 komma 8" → "6,8"
  const num = `(\\d+|${Object.keys(DIGITS).join('|')})`;
  out = out.replace(new RegExp(`\\b${num}\\s+komma\\s+${num}\\b`, 'gi'), (_m, a: string, b: string) => {
    const digit = (w: string) => DIGITS[w.toLowerCase()] ?? w;
    return `${digit(a)},${digit(b)}`;
  });

  // "blodtryck 148 över 92" → "blodtryck 148/92 mmHg"
  out = out.replace(
    /\b(blodtryck(et)?|bt)\b([^.!?]{0,20}?)(\d{2,3})\s*(över|\/)\s*(\d{2,3})\b(\s*mmhg)?/gi,
    (_m, label: string, _s, gap: string, sys: string, _sep, dia: string) =>
      `${label}${gap}${sys}/${dia} mmHg`,
  );

  // A bare glucose value gets its unit, which is the one staff drop most often.
  out = out.replace(
    /\b(blodsocker(et)?|p-glukos)\b([^.!?]{0,20}?)(\d+(?:[,.]\d+)?)(?![\d,.])(?!\s*(mmol|gånger|ggr|timmar|minuter|dagar|tabletter|enheter|st\b))/gi,
    (_m, label: string, _s, gap: string, value: string) => `${label}${gap}${value} mmol/L`,
  );

  return out;
}

interface Fragment {
  text: string;
  speaker: Speaker;
}

/** Shared core: classify fragments into a template's headings. */
function assemble(fragments: Fragment[], template: NoteTemplate): JournalSection[] {
  const targets = headings(template);
  const buckets = new Map<string, { parts: string[]; confidences: number[] }>();

  fragments.forEach((fragment, i) => {
    const result = classify(fragment.text, i, fragments.length, targets, fragment.speaker);
    if (result.dropped) return;
    const bucket = buckets.get(result.heading) ?? { parts: [], confidences: [] };
    const voiced = fragment.speaker === 'patient' ? toThirdPerson(fragment.text) : fragment.text;
    bucket.parts.push(normaliseMeasurements(voiced));
    bucket.confidences.push(result.confidence);
    buckets.set(result.heading, bucket);
  });

  const take = (name: string) => {
    const bucket = buckets.get(name);
    if (!bucket) return { text: '', confidence: 0 };
    const avg = bucket.confidences.reduce((a, b) => a + b, 0) / bucket.confidences.length;
    return { text: bucket.parts.join(' '), confidence: Math.round(avg * 100) / 100 };
  };

  return template.sokord.map<JournalSection>((spec) => {
    const own = take(spec.name);
    if (!spec.children) return { sokord: spec.name, ...own };

    const subsections: SubSection[] = spec.children.map((name) => ({ name, ...take(name) }));
    // A parent with children carries the confidence of whatever landed under it.
    const scored = [own, ...subsections].filter((s) => s.text);
    const confidence = scored.length
      ? Math.round((scored.reduce((a, b) => a + b.confidence, 0) / scored.length) * 100) / 100
      : 0;
    return { sokord: spec.name, text: own.text, confidence, subsections };
  });
}

/** Main entry point: free text in, structured note out. */
export function structureNote(source: string, templateId: TemplateId = 'omvardnad'): StructureResult {
  const template = templateById(templateId);
  const empty = emptySections(template);

  if (!source.trim()) {
    return { sections: empty, codes: [], warnings: [{ level: 'info', message: 'Skriv eller diktera underlaget för att skapa ett utkast.' }] };
  }

  const fragments = sentences(source).map<Fragment>((text) => ({ text: stripGreeting(text), speaker: 'other' }));
  const sections = assemble(fragments, template);

  return { sections, codes: suggestCodes(source), warnings: runQualityChecks(sections, source, templateId) };
}

/** Flatten a recorded conversation into the note's `source` field. */
export function transcriptToSource(utterances: Utterance[]): string {
  return utterances
    .filter((u) => u.final && u.text.trim())
    .map((u) => u.text.trim())
    .join(' ');
}

/** Entry point for live capture: a speaker-attributed conversation in,
 *  structured note out. Each utterance is classified with its speaker's prior,
 *  which is what makes ambient capture more accurate than plain dictation. */
export function structureConversation(
  utterances: Utterance[],
  templateId: TemplateId = 'omvardnad',
): StructureResult {
  const template = templateById(templateId);
  const usable = utterances.filter((u) => u.final && u.text.trim());

  if (usable.length === 0) {
    return {
      sections: emptySections(template),
      codes: [],
      warnings: [{ level: 'info', message: 'Starta inspelningen för att fylla anteckningen medan ni samtalar.' }],
    };
  }

  // One utterance can hold several sentences; classify at sentence level but
  // keep the speaker the whole way down.
  const fragments = usable.flatMap<Fragment>((u) =>
    sentences(u.text).map((text) => ({ text: stripGreeting(text), speaker: u.speaker })),
  );

  const sections = assemble(fragments, template);
  const source = transcriptToSource(usable);

  return { sections, codes: suggestCodes(source), warnings: runQualityChecks(sections, source, templateId) };
}

export function canSign(
  sections: JournalSection[],
  source: string,
  templateId: TemplateId = 'omvardnad',
): boolean {
  return !runQualityChecks(sections, source, templateId).some((w) => w.level === 'error');
}

/** Every word the note carries — used to re-run checks against edited text. */
export function sectionsToText(sections: JournalSection[]): string {
  return sections.map(fullText).filter(Boolean).join(' ');
}
