import type { CareFacility } from '../types';

export const facilities: CareFacility[] = [
  { id: 'f1', name: 'Södermalms vårdcentral', type: 'Vårdcentral', address: 'Ringvägen 52', municipality: 'Stockholm', phone: '08-123 45 01', openNow: true, hours: 'Mån–fre 08:00–17:00', waitMinutes: 25, eServices: true },
  { id: 'f2', name: 'Capio Vårdcentral Kungsholmen', type: 'Vårdcentral', address: 'S:t Eriksgatan 46', municipality: 'Stockholm', phone: '08-123 45 02', openNow: true, hours: 'Mån–fre 08:00–17:00', waitMinutes: 40, eServices: true },
  { id: 'f3', name: 'Karolinska Universitetssjukhuset Solna – Akuten', type: 'Akutmottagning', address: 'Eugeniavägen 3', municipality: 'Solna', phone: '08-123 45 03', openNow: true, hours: 'Dygnet runt', waitMinutes: 190, eServices: false },
  { id: 'f4', name: 'Södersjukhuset – Akutmottagning', type: 'Akutmottagning', address: 'Sjukhusbacken 10', municipality: 'Stockholm', phone: '08-123 45 04', openNow: true, hours: 'Dygnet runt', waitMinutes: 165, eServices: false },
  { id: 'f5', name: 'Närakut Nacka', type: 'Jourmottagning', address: 'Lasarettsvägen 4', municipality: 'Nacka', phone: '08-123 45 05', openNow: true, hours: 'Alla dagar 08:00–22:00', waitMinutes: 55, eServices: true },
  { id: 'f6', name: 'BVC Vasastan', type: 'Barnavårdscentral', address: 'Odengatan 20', municipality: 'Stockholm', phone: '08-123 45 06', openNow: false, hours: 'Mån–fre 08:30–16:00', waitMinutes: null, eServices: true },
  { id: 'f7', name: 'Folktandvården Liljeholmen', type: 'Folktandvård', address: 'Liljeholmstorget 7', municipality: 'Stockholm', phone: '08-123 45 07', openNow: true, hours: 'Mån–tors 07:30–16:30', waitMinutes: 15, eServices: true },
  { id: 'f8', name: 'Hemtjänst Södermalm Nord', type: 'Hemtjänst', address: 'Katarina Bangata 15', municipality: 'Stockholm', phone: '08-123 45 08', openNow: true, hours: 'Dygnet runt', waitMinutes: null, eServices: true },
  { id: 'f9', name: 'Täby vårdcentral', type: 'Vårdcentral', address: 'Attundavägen 5', municipality: 'Täby', phone: '08-123 45 09', openNow: false, hours: 'Mån–fre 08:00–17:00', waitMinutes: null, eServices: true },
  { id: 'f10', name: 'Närakut Huddinge', type: 'Jourmottagning', address: 'Hälsovägen 13', municipality: 'Huddinge', phone: '08-123 45 10', openNow: true, hours: 'Alla dagar 08:00–22:00', waitMinutes: 70, eServices: true },
];

export const careTypes = [
  'Vårdcentral', 'Akutmottagning', 'Jourmottagning', 'Barnavårdscentral', 'Folktandvård', 'Hemtjänst',
] as const;

export const municipalities = [...new Set(facilities.map((f) => f.municipality))].sort();
