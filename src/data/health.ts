import type {
  Appointment,
  LabPanel,
  Medication,
  MessageThread,
  Vaccination,
} from '../types';

/* Seed data for the hälsotjänster. Dates are generated relative to "now" so
 * the demo always shows a plausible mix of upcoming and past events instead
 * of aging out the way hard-coded dates would. */

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (d: number, hour = 9, minute = 0) => {
  const t = new Date(Date.now() + d * DAY);
  t.setHours(hour, minute, 0, 0);
  return t.toISOString();
};
const dateOnly = (d: number) => daysFromNow(d).slice(0, 10);

export const seedMedications: Medication[] = [
  // Britta Nilsson – polypharmacy typical for home care.
  { id: 'm1', patientId: 'p1', name: 'Metoprolol Sandoz', strength: '50 mg', form: 'depottablett', dosage: '1 tablett på morgonen', prescriber: 'Dr. Elin Wahlström', atc: 'C07AB02', refillsLeft: 2, expires: dateOnly(120), status: 'active' },
  { id: 'm2', patientId: 'p1', name: 'Alvedon', strength: '500 mg', form: 'tablett', dosage: '1–2 tabletter vid behov, högst 8 per dygn', prescriber: 'Dr. Elin Wahlström', atc: 'N02BE01', refillsLeft: 0, expires: dateOnly(35), status: 'active' },
  { id: 'm3', patientId: 'p1', name: 'Trombyl', strength: '75 mg', form: 'tablett', dosage: '1 tablett dagligen', prescriber: 'Dr. Elin Wahlström', atc: 'B01AC06', refillsLeft: 1, expires: dateOnly(200), status: 'active' },
  // Karl-Erik Sandberg
  { id: 'm4', patientId: 'p2', name: 'Enalapril Krka', strength: '10 mg', form: 'tablett', dosage: '1 tablett morgon och kväll', prescriber: 'Dr. Elin Wahlström', atc: 'C09AA02', refillsLeft: 3, expires: dateOnly(250), status: 'active' },
  // Amir Haddadi – psychiatric inpatient care.
  { id: 'm5', patientId: 'p4', name: 'Sertralin Teva', strength: '100 mg', form: 'tablett', dosage: '1 tablett på morgonen', prescriber: 'Dr. Samuel Okonkwo', atc: 'N06AB06', refillsLeft: 1, expires: dateOnly(90), status: 'active' },
  { id: 'm6', patientId: 'p4', name: 'Propavan', strength: '25 mg', form: 'tablett', dosage: '1–2 tabletter till natten vid behov', prescriber: 'Dr. Samuel Okonkwo', atc: 'N05CM06', refillsLeft: 0, expires: dateOnly(-10), status: 'expired' },
  // Lovisa Ekström
  { id: 'm7', patientId: 'p5', name: 'Desloratadin Glenmark', strength: '5 mg', form: 'tablett', dosage: '1 tablett dagligen under pollensäsong', prescriber: 'Dr. Elin Wahlström', atc: 'R06AX27', refillsLeft: 2, expires: dateOnly(160), status: 'active' },
  { id: 'm8', patientId: 'p5', name: 'Oralair', strength: '300 IR', form: 'frystorkad tablett', dosage: '1 tablett dagligen enligt schema', prescriber: 'Dr. Elin Wahlström', atc: 'V01AA02', refillsLeft: 0, expires: dateOnly(20), status: 'active' },
];

export const seedAppointments: Appointment[] = [
  { id: 'a1', patientId: 'p1', facilityName: 'Södermalms vårdcentral', caregiver: 'Dr. Elin Wahlström', reason: 'Årskontroll blodtryck', start: daysFromNow(6, 10, 30), durationMin: 30, kind: 'besok', status: 'booked' },
  { id: 'a2', patientId: 'p1', facilityName: 'Södermalms vårdcentral', caregiver: 'Distriktssköterska', reason: 'Provtagning inför årskontroll', start: daysFromNow(2, 8, 15), durationMin: 15, kind: 'besok', status: 'booked' },
  { id: 'a3', patientId: 'p1', facilityName: 'Södermalms vårdcentral', caregiver: 'Dr. Elin Wahlström', reason: 'Uppföljning läkemedel', start: daysFromNow(-40, 13, 0), durationMin: 30, kind: 'telefon', status: 'completed' },
  { id: 'a4', patientId: 'p4', facilityName: 'Norra Stockholms psykiatri', caregiver: 'Dr. Samuel Okonkwo', reason: 'Uppföljningssamtal', start: daysFromNow(4, 14, 0), durationMin: 45, kind: 'besok', status: 'booked' },
  { id: 'a5', patientId: 'p5', facilityName: 'Capio Vårdcentral Kungsholmen', caregiver: 'Dr. Elin Wahlström', reason: 'Allergiutredning, återbesök', start: daysFromNow(12, 9, 0), durationMin: 30, kind: 'video', status: 'booked' },
  { id: 'a6', patientId: 'p5', facilityName: 'Capio Vårdcentral Kungsholmen', caregiver: 'Astma/KOL-sjuksköterska', reason: 'Spirometri', start: daysFromNow(-15, 11, 0), durationMin: 40, kind: 'besok', status: 'completed' },
];

export const seedLabPanels: LabPanel[] = [
  {
    id: 'l1', patientId: 'p1', name: 'Blodstatus', takenAt: daysFromNow(-8, 8, 30), orderedBy: 'Dr. Elin Wahlström', status: 'ready',
    comment: 'Värdena är stabila jämfört med föregående kontroll. Ingen åtgärd behövs.',
    values: [
      { analyte: 'Hb', value: 128, unit: 'g/L', refLo: 117, refHi: 153 },
      { analyte: 'LPK', value: 6.2, unit: '10⁹/L', refLo: 3.5, refHi: 8.8 },
      { analyte: 'TPK', value: 245, unit: '10⁹/L', refLo: 165, refHi: 387 },
    ],
  },
  {
    id: 'l2', patientId: 'p1', name: 'Elstatus + kreatinin', takenAt: daysFromNow(-8, 8, 30), orderedBy: 'Dr. Elin Wahlström', status: 'ready',
    values: [
      { analyte: 'Natrium', value: 139, unit: 'mmol/L', refLo: 137, refHi: 145 },
      { analyte: 'Kalium', value: 3.3, unit: 'mmol/L', refLo: 3.5, refHi: 4.4 },
      { analyte: 'Kreatinin', value: 92, unit: 'µmol/L', refLo: 45, refHi: 90 },
    ],
  },
  {
    id: 'l3', patientId: 'p1', name: 'HbA1c', takenAt: daysFromNow(1, 8, 0), orderedBy: 'Dr. Elin Wahlström', status: 'awaiting',
    values: [],
  },
  {
    id: 'l4', patientId: 'p5', name: 'Allergiutredning IgE-panel', takenAt: daysFromNow(-20, 9, 15), orderedBy: 'Dr. Elin Wahlström', status: 'ready',
    comment: 'Förhöjt IgE mot björk och timotej, i linje med dina besvär. Vi går igenom svaret på återbesöket.',
    values: [
      { analyte: 'IgE totalt', value: 210, unit: 'kU/L', refLo: 0, refHi: 122 },
      { analyte: 'IgE björk', value: 14.2, unit: 'kU/L', refLo: 0, refHi: 0.35 },
      { analyte: 'IgE timotej', value: 8.7, unit: 'kU/L', refLo: 0, refHi: 0.35 },
    ],
  },
];

export const seedThreads: MessageThread[] = [
  {
    id: 't1', patientId: 'p1', subject: 'Inför din årskontroll', unit: 'Södermalms vårdcentral', readByPatient: false,
    messages: [
      { id: 't1m1', at: daysFromNow(-3, 14, 12), from: 'care', author: 'Dr. Elin Wahlström', text: 'Hej Britta! Inför årskontrollen vill jag att du tar blodprover några dagar innan besöket. Du kan boka provtagningstid här i e-tjänsterna. Hälsningar Elin' },
    ],
  },
  {
    id: 't2', patientId: 'p1', subject: 'Fråga om Alvedon', unit: 'Södermalms vårdcentral', readByPatient: true,
    messages: [
      { id: 't2m1', at: daysFromNow(-12, 10, 5), from: 'patient', author: 'Britta Nilsson', text: 'Hej, kan jag ta Alvedon samtidigt som mina hjärtmediciner?' },
      { id: 't2m2', at: daysFromNow(-11, 9, 40), from: 'care', author: 'Dr. Elin Wahlström', text: 'Hej Britta! Ja, det går bra att kombinera Alvedon med dina nuvarande läkemedel. Håll dig till högst 8 tabletter per dygn. Hör av dig om värken inte ger med sig.' },
    ],
  },
  {
    id: 't3', patientId: 'p4', subject: 'Uppföljning efter permission', unit: 'Norra Stockholms psykiatri', readByPatient: true,
    messages: [
      { id: 't3m1', at: daysFromNow(-2, 16, 30), from: 'care', author: 'Enxhi Sharra', text: 'Hej Amir! Fint att permissionen gick bra. Vi ses på uppföljningssamtalet – hör av dig innan om något känns oklart.' },
    ],
  },
  {
    id: 't4', patientId: 'p5', subject: 'Pollensäsongen', unit: 'Capio Vårdcentral Kungsholmen', readByPatient: false,
    messages: [
      { id: 't4m1', at: daysFromNow(-1, 11, 20), from: 'care', author: 'Astma/KOL-sjuksköterska', text: 'Hej Lovisa! Provsvaren från allergiutredningen har kommit. Du kan läsa dem under Egen provhantering, så pratar vi igenom dem på ditt videobesök.' },
    ],
  },
];

export const seedVaccinations: Vaccination[] = [
  { id: 'v1', patientId: 'p1', vaccine: 'Comirnaty', disease: 'Covid-19', dose: 'Dos 5', date: dateOnly(-190), site: 'Södermalms vårdcentral' },
  { id: 'v2', patientId: 'p1', vaccine: 'Vaxigrip Tetra', disease: 'Säsongsinfluensa', dose: 'Årlig dos', date: dateOnly(-250), site: 'Södermalms vårdcentral' },
  { id: 'v3', patientId: 'p1', vaccine: 'Apexxnar', disease: 'Pneumokocker', dose: 'Dos 1', date: dateOnly(-400), site: 'Södermalms vårdcentral' },
  { id: 'v4', patientId: 'p5', vaccine: 'Comirnaty', disease: 'Covid-19', dose: 'Dos 3', date: dateOnly(-500), site: 'Vaccinationsmottagning City' },
  { id: 'v5', patientId: 'p5', vaccine: 'diTeBooster', disease: 'Difteri/stelkramp', dose: 'Påfyllnadsdos', date: dateOnly(-800), site: 'Capio Vårdcentral Kungsholmen' },
];

/** Pharmacies a prescription can be nominated to, the way the NHS App lets a
 *  patient pick the pharmacy that dispenses their repeat prescriptions. */
export const pharmacies = [
  'Apoteket Hjärtat Ringen',
  'Apoteket Vasen, Södermalm',
  'Kronans Apotek S:t Eriksgatan',
  'Apoteket Scheele, Sergels torg',
];
