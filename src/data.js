const defaultPeople = [
  { id: 'platz-1', name: 'Platz 1', role: 'Steckkarte', accent: '#1fd6c8' },
  { id: 'platz-2', name: 'Platz 2', role: 'Steckkarte', accent: '#ffb52e' },
  { id: 'platz-3', name: 'Platz 3', role: 'Steckkarte', accent: '#ff5f87' },
  { id: 'platz-4', name: 'Platz 4', role: 'Steckkarte', accent: '#a9f06a' },
  { id: 'platz-5', name: 'Platz 5', role: 'Steckkarte', accent: '#8aa7ff' },
  { id: 'platz-6', name: 'Platz 6', role: 'Steckkarte', accent: '#e8e1c3' },
  { id: 'platz-7', name: 'Platz 7', role: 'Steckkarte', accent: '#c58cff' },
];

const accents = defaultPeople.map((person) => person.accent);

export const people = parseConfiguredPeople(import.meta.env?.VITE_GROUP_PEOPLE) || defaultPeople;

export const responseOptions = [
  { id: 'yes', label: 'Dabei', short: 'Ja', weight: 3 },
  { id: 'maybe', label: 'Vielleicht', short: 'Vielleicht', weight: 1 },
  { id: 'no', label: 'Geht nicht', short: 'Nein', weight: -4 },
];

export const stateVersion = 8;
export const defaultPlanId = 'naechstes-treffen';

export function createDefaultState(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const rangeStart = year === 2026 ? '2026-08-01' : `${year}-01-01`;
  const rangeEnd = `${year}-12-31`;
  const createdAt = referenceDate.toISOString();

  return {
    version: stateVersion,
    plans: [
      {
        id: defaultPlanId,
        title: 'Nächstes Gruppentreffen',
        location: 'Ort offen',
        rangeStart,
        rangeEnd,
        year,
        note: 'Ein Gruppenlink, klare Antworten, bester Termin.',
        createdBy: 'platz-1',
        createdAt,
      },
    ],
    responses: {
      [defaultPlanId]: {},
    },
    activity: [
      {
        id: 'seed-1',
        at: createdAt,
        text: `Terminkasten für ${year} gestartet`,
      },
    ],
  };
}

export const defaultState = createDefaultState();

function parseConfiguredPeople(value) {
  const names = String(value || '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 12);

  if (!names.length) return null;

  return names.map((name, index) => ({
    id: slugifyName(name, index),
    name,
    role: 'Gruppe',
    accent: accents[index % accents.length],
  }));
}

function slugifyName(name, index) {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return base || `person-${index + 1}`;
}
