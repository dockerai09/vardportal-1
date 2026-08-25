import type { TemplateId } from '../types';

/* =========================================================================
 *  Snabbfraser
 *
 *  The sentences staff write again and again — normalstatus, routine insatser,
 *  standard follow-up. Tapping one is faster and more consistent than typing
 *  it, and consistent wording is what makes a journal searchable later.
 *
 *  A phrase is attached to the heading it belongs under, parent or child, so
 *  the editor can offer exactly the right ones beside each field.
 * ========================================================================= */

export interface QuickPhrase {
  heading: string;
  text: string;
}

const OMVARDNAD: QuickPhrase[] = [
  { heading: 'Kontaktorsak', text: 'Planerat morgonbesök enligt genomförandeplan.' },
  { heading: 'Kontaktorsak', text: 'Planerat kvällsbesök enligt genomförandeplan.' },
  { heading: 'Kontaktorsak', text: 'Besök efter trygghetslarm.' },
  { heading: 'Status', text: 'Vaken och orienterad till tid, rum och person.' },
  { heading: 'Status', text: 'Opåverkat allmäntillstånd. Feberfri.' },
  { heading: 'Status', text: 'Huden hel och torr, inga tryckmärken.' },
  { heading: 'Bedömning', text: 'Stabilt allmäntillstånd, oförändrat sedan föregående besök.' },
  { heading: 'Åtgärd', text: 'Assisterat vid dusch och påklädning.' },
  { heading: 'Åtgärd', text: 'Läkemedel givna enligt dosett.' },
  { heading: 'Åtgärd', text: 'Hjälp vid måltid, åt hela portionen.' },
  { heading: 'Åtgärd', text: 'Kompressionsstrumpor påtagna.' },
  { heading: 'Planering', text: 'Följs upp vid nästa planerade besök.' },
  { heading: 'Planering', text: 'Kontakta sjuksköterska vid försämring.' },
];

const PSYK: QuickPhrase[] = [
  { heading: 'Kontaktorsak', text: 'Planerad omvårdnadskontakt under passet.' },
  { heading: 'Kontaktorsak', text: 'Nattillsyn enligt avdelningens rutin.' },
  { heading: 'Kontaktorsak', text: 'Planerat stödsamtal enligt vårdplan.' },
  { heading: 'Psykiskt status', text: 'Formellt klar och kontaktbar. Adekvat i samtalet.' },
  { heading: 'Psykiskt status', text: 'Nekar suicidtankar vid dagens bedömning.' },
  { heading: 'Psykiskt status', text: 'Orolig och rastlös, svårt att varva ner.' },
  { heading: 'Psykiskt status', text: 'Stämningsläget förbättrat sedan gårdagen.' },
  { heading: 'Somatiskt status', text: 'Inga somatiska besvär framkommer.' },
  { heading: 'Sömn', text: 'Sammanhängande sömn under natten.' },
  { heading: 'Sömn', text: 'Orolig natt med upprepade uppvaknanden.' },
  { heading: 'Nutrition', text: 'Åt hela portionen vid samtliga måltider.' },
  { heading: 'Nutrition', text: 'Nedsatt aptit, åt endast delar av måltiden.' },
  { heading: 'Aktivitet', text: 'Uppegående på avdelningen under dagen.' },
  { heading: 'Hygien', text: 'Skött sin hygien självständigt.' },
  { heading: 'Stöd', text: 'Personal fanns till hands under passet.' },
  { heading: 'Stöd', text: 'Tillsyn enligt schema, inga avvikelser.' },
  { heading: 'Samtal', text: 'Stödjande samtal genomfört enligt vårdplan.' },
  { heading: 'Träning', text: 'Deltog i planerad gruppaktivitet.' },
  { heading: 'Permission', text: 'Permission enligt överenskommelse, åter i tid.' },
  { heading: 'Läkemedel', text: 'Läkemedel givna enligt stående ordination.' },
  { heading: 'Bedömning', text: 'Ingen akut suicidrisk bedöms föreligga.' },
  { heading: 'Planering', text: 'Fortsatt sömnregistrering.' },
  { heading: 'Planering', text: 'Tas upp med läkare på ronden.' },
];

/** Normalstatus — the phrases a physician would otherwise retype every visit. */
const LAKARE: QuickPhrase[] = [
  { heading: 'Kontaktorsak', text: 'Planerat återbesök.' },
  { heading: 'Allmäntillstånd', text: 'Gott och opåverkat. Afebril.' },
  { heading: 'Hjärta och kärl', text: 'Regelbunden rytm, inga biljud. Inga perifera ödem.' },
  { heading: 'Lungor', text: 'Vesikulära andningsljud bilateralt, inga rassel eller ronki.' },
  { heading: 'Buk', text: 'Mjuk och oöm, inga resistenser. Normala tarmljud.' },
  { heading: 'Neurologiskt', text: 'Grovneurologiskt utan anmärkning.' },
  { heading: 'Psykiskt', text: 'Adekvat kontakt, inga tecken till nedstämdhet.' },
  { heading: 'Bedömning', text: 'Inga tecken till organskada vid dagens undersökning.' },
  { heading: 'Ordination', text: 'Oförändrad medicinering.' },
  { heading: 'Ordination', text: 'Provtagning beställd: blodstatus, CRP, kreatinin.' },
  { heading: 'Plan', text: 'Återbesök om tre månader.' },
  { heading: 'Plan', text: 'Åter vid försämring eller utebliven effekt.' },
];

const AKUT: QuickPhrase[] = [
  { heading: 'Kontaktorsak', text: 'Inkommer med ambulans.' },
  { heading: 'Vitalparametrar', text: 'Andningsfrekvens 16, saturation 98 % på luft, puls 76, blodtryck 130/80 mmHg, temp 36,8 °C.' },
  { heading: 'Allmäntillstånd', text: 'Cirkulatoriskt och respiratoriskt stabil.' },
  { heading: 'Riktat status', text: 'Ingen ömhet vid palpation. Fri rörlighet.' },
  { heading: 'Bedömning', text: 'Ingen misstanke om allvarlig bakomliggande orsak.' },
  { heading: 'Åtgärd', text: 'Smärtstillande givet på plats.' },
  { heading: 'Plan', text: 'Hemgång med råd om återkomst vid försämring.' },
];

const BY_TEMPLATE: Record<TemplateId, QuickPhrase[]> = {
  omvardnad: OMVARDNAD,
  'psyk-omvardnad': PSYK,
  lakaranteckning: LAKARE,
  akutanteckning: AKUT,
};

/** Phrases offered beside one field. */
export function phrasesFor(templateId: TemplateId, heading: string): QuickPhrase[] {
  return BY_TEMPLATE[templateId].filter((p) => p.heading === heading);
}
