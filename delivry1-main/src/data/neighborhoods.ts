export const BIR_ALI_NEIGHBORHOODS = [
  'وسط المدينة (شارع الحبيب بورقيبة)',
  'حي النور',
  'حي الخضراء',
  'حي الاستقلال',
  'حي الرياض',
  'بئر علي القديمة',
  'طريق صفاقس (كم 1 - 3)',
  'طريق قفصة وسيدي بوزيد',
  'طريق الصخيرة',
  'قرب محطة القطار واللواج',
  'حي الفلاح',
  'عمادة وادي الشيخ',
  'عمادة سيدي علي بن عابد',
] as const;

export type Neighborhood = (typeof BIR_ALI_NEIGHBORHOODS)[number];

export interface NeighborhoodCoord {
  key: string;
  labelAr: string;
  labelFr: string;
  x: number; // SVG 0-600
  y: number; // SVG 0-360
  zone: string;
}

export const NEIGHBORHOOD_COORDS: NeighborhoodCoord[] = [
  { key: 'وسط المدينة', labelAr: 'وسط المدينة', labelFr: 'Centre-Ville', x: 300, y: 175, zone: 'Z1' },
  { key: 'حي النور', labelAr: 'حي النور', labelFr: 'Cité Ennour', x: 215, y: 120, zone: 'Z2' },
  { key: 'حي الخضراء', labelAr: 'حي الخضراء', labelFr: 'Cité El Khadra', x: 425, y: 115, zone: 'Z3' },
  { key: 'حي الاستقلال', labelAr: 'حي الاستقلال', labelFr: 'Cité Indépendance', x: 325, y: 245, zone: 'Z1' },
  { key: 'حي الرياض', labelAr: 'حي الرياض', labelFr: 'Cité Riadh', x: 185, y: 210, zone: 'Z2' },
  { key: 'بئر علي القديمة', labelAr: 'بئر علي القديمة', labelFr: 'Bir Ali Ancien', x: 260, y: 280, zone: 'Z4' },
  { key: 'طريق صفاقس', labelAr: 'طريق صفاقس', labelFr: 'Route de Sfax', x: 510, y: 95, zone: 'Z3' },
  { key: 'طريق قفصة', labelAr: 'طريق قفصة', labelFr: 'Route de Gafsa', x: 95, y: 165, zone: 'Z5' },
  { key: 'طريق الصخيرة', labelAr: 'طريق الصخيرة', labelFr: 'Route de Skhira', x: 455, y: 265, zone: 'Z4' },
  { key: 'محطة القطار', labelAr: 'محطة اللواج', labelFr: 'Gare & Louage', x: 245, y: 205, zone: 'Z1' },
  { key: 'حي الفلاح', labelAr: 'حي الفلاح', labelFr: 'Cité El Fellah', x: 130, y: 85, zone: 'Z5' },
  { key: 'وادي الشيخ', labelAr: 'وادي الشيخ', labelFr: 'Oued Cheikh', x: 120, y: 295, zone: 'Z6' },
  { key: 'سيدي علي بن عابد', labelAr: 'سيدي علي بن عابد', labelFr: 'Sidi Ali Ben Abed', x: 495, y: 195, zone: 'Z6' },
];

export function resolveNeighborhoodCoord(raw: string): NeighborhoodCoord {
  const normalized = (raw || '').trim();
  const match = NEIGHBORHOOD_COORDS.find((c) => normalized.includes(c.key) || c.key.includes(normalized));
  return match || NEIGHBORHOOD_COORDS[0];
}

export function estimateDistanceKm(a: NeighborhoodCoord, b: NeighborhoodCoord): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const distPx = Math.sqrt(dx * dx + dy * dy);
  return Math.max(0.4, parseFloat((distPx / 75).toFixed(1)));
}
