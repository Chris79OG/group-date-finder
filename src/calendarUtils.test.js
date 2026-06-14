import { describe, expect, it } from 'vitest';
import {
  analyzePlan,
  createWhatsAppText,
  generateDateOptions,
  getGroupIdFromLocation,
  normalizeState,
  summarizeDateOption,
} from './calendarUtils.js';
import { createDefaultState, people } from './data.js';

const plan = {
  id: 'naechstes-treffen',
  title: 'Nächstes Treffen',
  location: 'Ort offen',
  rangeStart: '2026-08-01',
  rangeEnd: '2026-08-07',
  year: 2026,
};

describe('calendar helpers', () => {
  it('reads the group id from the share path', () => {
    expect(getGroupIdFromLocation('/g/freunde-abc123', 'fallback')).toBe('freunde-abc123');
    expect(getGroupIdFromLocation('/', 'fallback')).toBe('fallback');
  });

  it('preserves plan data versions for storage migrations', () => {
    expect(normalizeState({ version: 7, plans: [plan] }).version).toBe(7);
    expect(normalizeState({}).version).toBe(1);
  });

  it('rolls the default calendar into 2027 when the year changes', () => {
    const state2027 = createDefaultState(new Date('2027-01-02T12:00:00.000Z'));
    const plan2027 = state2027.plans[0];

    expect(plan2027.year).toBe(2027);
    expect(plan2027.rangeStart).toBe('2027-01-01');
    expect(plan2027.rangeEnd).toBe('2027-12-31');
    expect(generateDateOptions(plan2027, 'year-all')).toHaveLength(365);
  });

  it('generates every date in a selected range', () => {
    expect(generateDateOptions(plan, 'range')).toEqual([
      '2026-08-01',
      '2026-08-02',
      '2026-08-03',
      '2026-08-04',
      '2026-08-05',
      '2026-08-06',
      '2026-08-07',
    ]);
  });

  it('can generate a year weekend radar without showing all 365 days', () => {
    const dates = generateDateOptions(plan, 'year-weekends');
    expect(dates).toContain('2026-01-02');
    expect(dates).toContain('2026-01-03');
    expect(dates).toContain('2026-01-04');
    expect(dates).not.toContain('2026-01-05');
  });

  it('scores yes and maybe above open and no responses', () => {
    const summary = summarizeDateOption('2026-08-07', {
      [people[0].id]: 'yes',
      [people[1].id]: 'maybe',
      [people[4].id]: 'no',
    });

    expect(summary.score).toBe(0);
    expect(summary.yesCount).toBe(1);
    expect(summary.maybeCount).toBe(1);
    expect(summary.noCount).toBe(1);
    expect(summary.buckets.open.map((person) => person.id)).toContain(people[2].id);
  });

  it('selects the strongest date and renders a WhatsApp report', () => {
    const state = {
      version: 7,
      plans: [plan],
      responses: {
        'naechstes-treffen': {
          '2026-08-07': { [people[0].id]: 'yes' },
          '2026-08-06': { [people[0].id]: 'yes', [people[1].id]: 'yes', [people[2].id]: 'maybe' },
        },
      },
      activity: [],
    };

    expect(analyzePlan(state, plan.id).best.date).toBe('2026-08-06');
    const text = createWhatsAppText(state, 'https://example.test/g/freunde', plan.id);
    expect(text).toContain('Group Date Finder');
    expect(text).toContain('Terminfindung: Nächstes Treffen');
    expect(text).toContain('Aktueller Vorschlag: Donnerstag, 06. August 2026');
    expect(text).toContain('Adresse: https://example.test/g/freunde');
  });
});
