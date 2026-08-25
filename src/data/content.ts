import type { Article, Category } from '../types';

export const categories: Category[] = [
  { slug: 'liv-halsa', title: 'Liv & hälsa', intro: 'Råd om sömn, stress, mat, motion och tobak.', icon: '🫀' },
  { slug: 'barn-gravid', title: 'Barn & gravid', intro: 'Graviditet, förlossning, spädbarn och barnhälsovård.', icon: '👶' },
  { slug: 'olyckor-skador', title: 'Olyckor & skador', intro: 'Första hjälpen, sårvård, brännskador och benbrott.', icon: '🩹' },
  { slug: 'sjukdomar-besvar', title: 'Sjukdomar & besvär', intro: 'Symtom, sjukdomar och vad du kan göra själv.', icon: '🌡️' },
  { slug: 'undersokning-behandling', title: 'Undersökning & behandling', intro: 'Provtagning, operationer, läkemedel och rehabilitering.', icon: '🔬' },
  { slug: 'sa-fungerar-varden', title: 'Så fungerar vården', intro: 'Dina rättigheter, avgifter, remisser och journalen.', icon: '🏥' },
];

export const articles: Article[] = [
  {
    slug: 'varden-i-sommar',
    title: 'Vården i sommar – så får du hjälp',
    category: 'sa-fungerar-varden',
    lead: 'Vårdcentralerna i Stockholms län har öppet som vanligt i sommar. Här ser du vart du vänder dig när du behöver vård.',
    body: [
      'Vid besvär som inte kan vänta men som inte är livshotande kontaktar du i första hand din vårdcentral. Många mottagningar erbjuder digitala besök via e-tjänsterna.',
      'Ring 1177 för sjukvårdsrådgivning dygnet runt. Sjuksköterskan gör en bedömning och hänvisar dig rätt.',
      'Vid livshotande tillstånd – ring alltid 112.',
    ],
    updated: '2026-06-18',
    region: 'Stockholm',
    featured: true,
  },
  {
    slug: 'sa-skyddar-du-dig-mot-solen',
    title: 'Så skyddar du dig mot solen',
    category: 'liv-halsa',
    lead: 'Solen är som starkast mitt på dagen. Med enkla vanor minskar du risken för hudcancer betydligt.',
    body: [
      'Sök skugga mellan klockan 11 och 15, särskilt under sommarhalvåret.',
      'Använd solskyddsfaktor 30 eller högre och smörj om ofta, framför allt efter bad.',
      'Barn under ett år ska inte vistas i direkt solljus.',
    ],
    updated: '2026-05-30',
    featured: true,
  },
  {
    slug: 'massling-bra-att-veta',
    title: 'Mässling – det här är bra att veta',
    category: 'sjukdomar-besvar',
    lead: 'Mässling är mycket smittsamt men vaccinet ger ett gott skydd. Kontrollera att du och dina barn är vaccinerade.',
    body: [
      'Symtomen börjar ofta som en förkylning med hög feber, hosta och röda ögon. Efter några dagar kommer utslag som börjar i ansiktet.',
      'Om du misstänker mässling – ring vårdcentralen eller 1177 innan du åker dit, så att andra inte smittas.',
      'Vaccinet ingår i det allmänna vaccinationsprogrammet och ges vid 18 månader och 6–8 års ålder.',
    ],
    updated: '2026-07-02',
    featured: true,
  },
  {
    slug: 'sa-ar-du-saker-i-vattnet',
    title: 'Så är du säker i vattnet',
    category: 'olyckor-skador',
    lead: 'Drunkning sker ofta tyst och snabbt. Håll alltid uppsikt över barn som badar.',
    body: [
      'Barn ska ha uppsikt av en vuxen som är inom armlängds avstånd.',
      'Använd flytväst i båt – även vid korta turer.',
      'Hoppa aldrig i okänt vatten.',
    ],
    updated: '2026-06-24',
  },
  {
    slug: 'tbe-vaccin-barn',
    title: 'Nu får fler barn gratis TBE-vaccin',
    category: 'barn-gravid',
    lead: 'Region Stockholm utökar erbjudandet om kostnadsfri TBE-vaccination för barn som bor eller vistas i länet.',
    body: [
      'TBE sprids med fästingar och kan ge hjärninflammation. Vaccinet ges i flera doser.',
      'Boka tid via e-tjänsterna eller kontakta din vaccinationsmottagning.',
    ],
    updated: '2026-05-12',
    region: 'Stockholm',
  },
  {
    slug: 'ordna-ditt-reseapotek',
    title: 'Ordna ditt reseapotek',
    category: 'liv-halsa',
    lead: 'Ett litet reseapotek gör resan tryggare. Här är vad som är bra att ha med.',
    body: [
      'Ta med febernedsättande, plåster, sårtvätt och eventuella egna läkemedel i handbagaget.',
      'Har du recept på viktiga läkemedel – ta med intyg om du reser utanför EU.',
    ],
    updated: '2026-04-08',
  },
  {
    slug: 'bli-blodgivare',
    title: 'Bli blodgivare',
    category: 'sa-fungerar-varden',
    lead: 'Blod går inte att tillverka. Som blodgivare räddar du liv – det tar ungefär 30 minuter.',
    body: [
      'Du kan bli blodgivare om du är mellan 18 och 60 år, väger minst 50 kilo och är frisk.',
      'Anmäl dig via geblod.nu och boka tid på en mottagning i länet.',
    ],
    updated: '2026-03-19',
    region: 'Stockholm',
  },
  {
    slug: 'giftiga-svampar',
    title: 'Lär dig vilka svampar som är giftiga',
    category: 'olyckor-skador',
    lead: 'Vissa svampar kan ge livshotande förgiftning. Plocka bara det du säkert känner igen.',
    body: [
      'Vit flugsvamp och lömsk flugsvamp är de farligaste i Sverige.',
      'Vid misstänkt svampförgiftning – ring Giftinformationscentralen på 010-456 67 00.',
    ],
    updated: '2026-08-11',
  },
  {
    slug: 'journalen-pa-natet',
    title: 'Journalen på nätet – vad du kan se',
    category: 'sa-fungerar-varden',
    lead: 'Du kan läsa journalanteckningar, provsvar, diagnoser och läkemedel via e-tjänsterna.',
    body: [
      'Anteckningar visas normalt så snart de har signerats av vårdpersonalen.',
      'Du kan se en logg över vilka som har öppnat din journal.',
      'Vissa uppgifter kan vara spärrade, till exempel efter en menprövning.',
    ],
    updated: '2026-02-27',
  },
];

export const articleBySlug = (slug: string) => articles.find((a) => a.slug === slug);
export const articlesByCategory = (slug: string) => articles.filter((a) => a.category === slug);
export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);
