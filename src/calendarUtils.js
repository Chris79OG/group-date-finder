import { people, responseOptions } from './data.js';

const optionById = new Map(responseOptions.map((option) => [option.id, option]));

export function normalizeState(input) {
  const state = input && typeof input === 'object' ? input : {};
  const plans = Array.isArray(state.plans) ? state.plans : [];
  const responses = state.responses && typeof state.responses === 'object' ? state.responses : {};
  const activity = Array.isArray(state.activity) ? state.activity : [];

  return {
    version: typeof state.version === 'number' ? state.version : 1,
    plans,
    responses,
    activity,
  };
}

export function getGroupIdFromLocation(pathname, fallback) {
  const match = pathname.match(/\/g\/([^/]+)/);
  return decodeURIComponent(match?.[1] || fallback || 'demo-group');
}

export function formatDate(dateValue, withWeekday = true) {
  if (!dateValue) return 'Datum offen';
  const date = parseLocalDate(dateValue);
  if (!date) return 'Datum offen';
  return new Intl.DateTimeFormat('de-DE', {
    weekday: withWeekday ? 'long' : undefined,
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateValue) {
  const date = parseLocalDate(dateValue);
  if (!date) return 'Datum offen';
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  }).format(date);
}

export function formatRange(plan) {
  return `${formatDate(plan.rangeStart, false)} bis ${formatDate(plan.rangeEnd, false)}`;
}

export function generateDateOptions(plan, mode = 'range') {
  const start = mode.startsWith('year') ? `${plan.year || 2026}-01-01` : plan.rangeStart;
  const end = mode.startsWith('year') ? `${plan.year || 2026}-12-31` : plan.rangeEnd;
  const dates = enumerateDates(start, end);

  if (mode === 'year-weekends') {
    return dates.filter((dateValue) => {
      const day = parseLocalDate(dateValue).getDay();
      return day === 0 || day === 5 || day === 6;
    });
  }

  return dates;
}

export function summarizeDateOption(dateValue, responses = {}) {
  const buckets = {
    yes: [],
    maybe: [],
    no: [],
    open: [],
  };

  let score = 0;
  people.forEach((person) => {
    const response = responses[person.id];
    if (!response) {
      buckets.open.push(person);
      return;
    }

    buckets[response]?.push(person);
    score += optionById.get(response)?.weight || 0;
  });

  return {
    date: dateValue,
    score,
    buckets,
    answered: people.length - buckets.open.length,
    yesCount: buckets.yes.length,
    maybeCount: buckets.maybe.length,
    noCount: buckets.no.length,
    openCount: buckets.open.length,
  };
}

export function analyzePlan(state, planId, mode = 'range') {
  const normalized = normalizeState(state);
  const plan = normalized.plans.find((item) => item.id === planId) || normalized.plans[0];
  if (!plan) return null;

  const planResponses = normalized.responses[plan.id] || {};
  const options = generateDateOptions(plan, mode).map((dateValue) =>
    summarizeDateOption(dateValue, planResponses[dateValue] || {})
  );

  const ranked = [...options].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.yesCount !== a.yesCount) return b.yesCount - a.yesCount;
    if (a.noCount !== b.noCount) return a.noCount - b.noCount;
    return a.date.localeCompare(b.date);
  });

  const best = ranked[0] || null;
  const second = ranked[1] || null;
  const confidence = getConfidence(best);
  const missing = best?.buckets.open || [];

  return {
    plan,
    options,
    ranked,
    topOptions: ranked.slice(0, 3),
    best,
    second,
    confidence,
    magicLine: buildMagicLine(best, second, missing, mode),
    missing,
  };
}

export function createWhatsAppText(state, groupUrl, planId, mode = 'range') {
  const analysis = analyzePlan(state, planId, mode);
  const lines = ['Group Date Finder'];

  if (analysis?.plan) {
    lines.push('');
    lines.push(`Terminfindung: ${analysis.plan.title}`);
    lines.push(`Ort: ${analysis.plan.location}`);
    lines.push(`Zeitraum: ${mode.startsWith('year') ? analysis.plan.year : formatRange(analysis.plan)}`);
    lines.push('');

    if (analysis.best) {
      lines.push(`Aktueller Vorschlag: ${formatDate(analysis.best.date)}`);
      lines.push(`Dabei: ${names(analysis.best.buckets.yes) || '-'}`);
      lines.push(`Vielleicht: ${names(analysis.best.buckets.maybe) || '-'}`);
      lines.push(`Geht nicht: ${names(analysis.best.buckets.no) || '-'}`);
      lines.push(`Noch offen: ${names(analysis.best.buckets.open) || '-'}`);
      lines.push('');
      lines.push(`Auswertung: ${analysis.magicLine}`);
    }
  }

  lines.push('');
  lines.push('Bitte Link öffnen, Namen wählen und pro Tag kurz tippen: Dabei / Vielleicht / Geht nicht.');
  lines.push(`Adresse: ${groupUrl}`);
  return lines.join('\n');
}

export function createIcsEvent(plan, dateValue) {
  const start = toIcsDate(dateValue, '18:00');
  const end = toIcsDate(dateValue, '21:00');
  const uid = `${plan.id}-${dateValue}@group-date-finder.local`;
  const description = [plan.note, 'Gefunden mit Group Date Finder.'].filter(Boolean).join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Group Date Finder//DE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsDate(new Date().toISOString().slice(0, 10), '12:00')}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(plan.title)}`,
    `LOCATION:${escapeIcs(plan.location || '')}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function enumerateDates(startValue, endValue) {
  const start = parseLocalDate(startValue);
  const end = parseLocalDate(endValue);
  if (!start || !end || start > end) return [];

  const dates = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < 370) {
    dates.push(toDateInputValue(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function getConfidence(best) {
  if (!best || best.answered === 0) return 'wartet auf Antworten';
  if (best.answered <= 2) return 'frühe Tendenz';
  if (best.noCount === 0 && best.yesCount >= 4) return 'stark';
  if (best.yesCount + best.maybeCount >= 4) return 'brauchbar';
  return 'offen';
}

function buildMagicLine(best, second, missing, mode) {
  if (!best || best.answered === 0) {
    return 'Noch keine echte Tendenz. Erst zwei bis drei Antworten einsammeln.';
  }

  const opener = `${formatShortDate(best.date)} liegt vorn`;
  const delta = second ? best.score - second.score : best.score;
  const missingText = missing.length ? `${names(missing)} fehlen noch` : 'alle haben reagiert';
  const modeText = mode === 'year-weekends' ? 'bei den Wochenenden im Jahr' : 'im Zeitraum';

  if (delta >= 4 && best.noCount === 0) {
    return `${opener} ${modeText}. ${missingText}. Das sieht ziemlich belastbar aus.`;
  }

  if (best.noCount > 0) {
    return `${opener}, aber es gibt Absagen. ${missingText}, bevor ihr fest zusagt.`;
  }

  return `${opener}. ${missingText}. Noch nicht endgültig, aber ein guter Vorschlag.`;
}

function names(list) {
  return list.map((person) => person.name).join(', ');
}

function parseLocalDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(`${dateValue}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toIcsDate(dateValue, timeValue) {
  const [year, month, day] = dateValue.split('-');
  const [hour, minute] = timeValue.split(':');
  return `${year}${month}${day}T${hour}${minute}00`;
}

function escapeIcs(value) {
  return String(value)
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}
