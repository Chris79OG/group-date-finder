import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BrainCircuit,
  CalendarCheck,
  CalendarDays,
  Check,
  CircleHelp,
  Copy,
  Download,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  Radar,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { defaultState, people } from './data.js';
import {
  analyzePlan,
  createIcsEvent,
  createWhatsAppText,
  formatDate,
  formatRange,
  formatShortDate,
  getGroupIdFromLocation,
  normalizeState,
} from './calendarUtils.js';
import { createCalendarStore } from './storage.js';

const selectedPersonKey = 'group-date-finder:selected-person';

export default function App() {
  const groupId = getGroupIdFromLocation(
    window.location.pathname,
    import.meta.env.VITE_DEFAULT_GROUP_ID || 'demo-group'
  );
  const groupUrl = `${window.location.origin}/g/${encodeURIComponent(groupId)}`;
  const groupName = formatGroupName(groupId);
  const store = useMemo(() => createCalendarStore(groupId), [groupId]);
  const [state, setState] = useState(defaultState);
  const [selectedPerson, setSelectedPerson] = useState(() => window.localStorage.getItem(selectedPersonKey) || '');
  const [mode, setMode] = useState('range');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const didLoad = useRef(false);

  useEffect(() => {
    let alive = true;
    store
      .load()
      .then((loaded) => {
        if (!alive) return;
        setState(loaded);
        setLoading(false);
        didLoad.current = true;
      })
      .catch((err) => {
        console.error(err);
        if (!alive) return;
        setError('Gemeinsamer Speicher nicht erreichbar. Diese Vorschau läuft nur auf diesem Gerät weiter.');
        setLoading(false);
        didLoad.current = true;
      });
    return () => {
      alive = false;
    };
  }, [store]);

  useEffect(() => {
    if (!didLoad.current) return;
    const timer = window.setTimeout(() => {
      setSaving(true);
      store
        .save(state)
        .catch((err) => {
          console.error(err);
          setError('Speichern hat gerade nicht geklappt. Bitte später nochmal tippen.');
        })
        .finally(() => setSaving(false));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state, store]);

  const selected = people.find((person) => person.id === selectedPerson);
  const currentPlan = state.plans[0];
  const analysis = useMemo(() => analyzePlan(state, currentPlan?.id, mode), [state, currentPlan?.id, mode]);
  const answeredDates = analysis?.options.filter((option) => option.answered > 0).length || 0;
  const bestHasAnswers = Boolean(analysis?.best && analysis.best.answered > 0);

  const choosePerson = (personId) => {
    setSelectedPerson(personId);
    window.localStorage.setItem(selectedPersonKey, personId);
  };

  const setResponse = (planId, dateValue, responseId) => {
    if (!selectedPerson) {
      setToast('Erst kurz deinen Steckplatz wählen.');
      return;
    }

    setState((current) => {
      const previous = normalizeState(current);
      const person = people.find((item) => item.id === selectedPerson);
      const planResponses = { ...(previous.responses[planId] || {}) };
      const dayResponses = { ...(planResponses[dateValue] || {}) };
      const nextResponse = dayResponses[selectedPerson] === responseId ? undefined : responseId;

      if (nextResponse) dayResponses[selectedPerson] = nextResponse;
      else delete dayResponses[selectedPerson];

      return {
        ...previous,
        responses: {
          ...previous.responses,
          [planId]: {
            ...planResponses,
            [dateValue]: dayResponses,
          },
        },
        activity: [
          {
            id: crypto.randomUUID(),
            at: new Date().toISOString(),
            text: `${person?.name || 'Jemand'} hat ${formatShortDate(dateValue)} markiert.`,
          },
          ...previous.activity,
        ].slice(0, 8),
      };
    });
  };

  const cycleResponse = (planId, dateValue) => {
    if (!selectedPerson) {
      setToast('Erst kurz deinen Steckplatz wählen.');
      return;
    }

    const currentResponse = state.responses[planId]?.[dateValue]?.[selectedPerson] || '';
    const nextResponse = currentResponse === 'yes' ? 'maybe' : currentResponse === 'maybe' ? 'no' : currentResponse === 'no' ? 'no' : 'yes';
    setResponse(planId, dateValue, nextResponse);
  };

  const shareToWhatsApp = async () => {
    const text = createWhatsAppText(state, groupUrl, currentPlan?.id, mode);
    if (navigator.share) {
      await navigator.share({ title: 'Group Date Finder', text, url: groupUrl }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text);
    setToast('Stand kopiert.');
  };

  const copyGroupLink = async () => {
    await navigator.clipboard.writeText(groupUrl);
    setToast('Gruppenlink kopiert.');
  };

  const downloadBestIcs = () => {
    if (!analysis?.best || !analysis?.plan) return;
    const blob = new Blob([createIcsEvent(analysis.plan, analysis.best.date)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${analysis.plan.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${analysis.best.date}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <main className="app-shell loading-screen">
        <Loader2 className="spin" size={32} />
        <span>Terminrunde wird vorbereitet...</span>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <div className="ambient-table" aria-hidden="true" />
      <section className="hero-band">
        <nav className="topbar" aria-label="Group Date Finder">
          <div className="brand-mark">
            <CalendarDays size={19} />
            <span>Group Date Finder</span>
          </div>
        </nav>

        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={15} />
              WhatsApp first. No accounts. No planning drama.
            </span>
            <h1>Find the date where people already are.</h1>
            <p>
              Drop one link into a group chat, let everyone pick a slot and tap available days.
              The app turns scattered replies into a clear best date.
            </p>
            <div className="hero-actions">
              <button className="primary-action" type="button" onClick={shareToWhatsApp}>
                <MessageCircle size={18} />
                Share to WhatsApp
              </button>
              <button className="secondary-action" type="button" onClick={copyGroupLink}>
                <Link2 size={18} />
                Copy group link
              </button>
            </div>
          </div>

          <aside className="hero-status ai-status has-visual-slot" aria-label="Gruppenstatus">
            <div className="status-visual-slot" aria-hidden="true">
              <span className="signal-grid" />
              <span className="signal-card one" />
              <span className="signal-card two" />
              <span className="signal-card three" />
              <span className="wake-grain" />
              <span className="wake-stamp" />
              <span className="wake-mode wake-mode-photo">Chat</span>
              <span className="wake-mode wake-mode-now">Date</span>
            </div>
            <div className="status-topline">
              <BrainCircuit size={18} />
              {groupName}
            </div>
            {bestHasAnswers ? (
              <>
                <strong>{formatShortDate(analysis.best.date)}</strong>
                <span>{analysis.plan.title}</span>
                <small>{analysis.confidence}</small>
                <div className="mini-score">
                  <span>{analysis.best.yesCount} dabei</span>
                  <span>{analysis.best.maybeCount} vielleicht</span>
                  <span>{analysis.best.openCount} offen</span>
                </div>
              </>
            ) : (
              <>
                <strong>Start with one tap</strong>
                <span>Everyone marks possible days. The board turns the answers into a ranked shortlist.</span>
              </>
            )}
          </aside>
        </div>
      </section>

      <section className="person-dock" aria-label="Person wählen">
        <div className="dock-copy">
          <UsersRound size={18} />
          <div>
            <strong>{selected ? `Du steckst als ${selected.name}` : 'Wer steckt gerade ein?'}</strong>
            <span>Choose a slot once. This device remembers it for the next visit.</span>
          </div>
        </div>
        <div className="person-list">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className={`person-chip ${selectedPerson === person.id ? 'active' : ''}`}
              style={{ '--person-accent': person.accent }}
              onClick={() => choosePerson(person.id)}
              aria-label={person.name}
            >
              <span>{person.name.slice(0, 1)}</span>
              {person.name}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <section className="notice error">
          <CircleHelp size={17} />
          {error}
        </section>
      )}

      <section className="radar-section">
        <div className="plan-header">
          <div>
            <span>Terminfindung</span>
            <h2>Welche Tage passen?</h2>
            <p>
              <MapPin size={15} />
              {analysis?.plan?.title} · {analysis?.plan?.location}
            </p>
          </div>
          <div className="mode-switch" aria-label="Zeitraum wählen">
            <button className={mode === 'range' ? 'active' : ''} type="button" onClick={() => setMode('range')}>
              Bereich
            </button>
            <button className={mode === 'year-weekends' ? 'active' : ''} type="button" onClick={() => setMode('year-weekends')}>
              Wochenenden
            </button>
            <button className={mode === 'year-all' ? 'active' : ''} type="button" onClick={() => setMode('year-all')}>
              Jahr
            </button>
          </div>
        </div>

        <div className="radar-grid">
          <aside className="magic-panel">
            <span>
              <Radar size={16} />
              Trefferanzeige
            </span>
            <h3>{bestHasAnswers ? formatDate(analysis.best.date) : 'Noch kein Vorschlag'}</h3>
            <p>{bestHasAnswers ? analysis.magicLine : 'Choose a slot and tap dates. The board weighs yes, maybe, no, and missing answers.'}</p>
            <div className="finder-steps" aria-label="So funktioniert es">
              <div>
                <strong>1</strong>
                <span>Namen wählen</span>
              </div>
              <div>
                <strong>2</strong>
                <span>Tage antippen</span>
              </div>
              <div>
                <strong>3</strong>
                <span>Stand teilen</span>
              </div>
            </div>
            <div className="radar-stats" aria-label="Fortschritt">
              <div>
                <strong>{answeredDates}</strong>
                <span>Tage mit Stimmen</span>
              </div>
              <div>
                <strong>{analysis?.options.length || 0}</strong>
                <span>Tage in der Suche</span>
              </div>
            </div>
            <div className="top-options">
              {bestHasAnswers ? (
                analysis.topOptions.slice(0, 4).map((option, index) => (
                  <div key={option.date} className={index === 0 ? 'winner' : ''}>
                    <strong>{index + 1}. {formatShortDate(option.date)}</strong>
                    <small>{option.yesCount} ja / {option.maybeCount} vielleicht / {option.noCount} nein</small>
                  </div>
                ))
              ) : (
                <div>
                <strong>Noch keine Treffer</strong>
                <small>Nach den ersten Stimmen entsteht hier automatisch die Rangliste.</small>
                </div>
              )}
            </div>
            <button type="button" className="secondary-action" onClick={downloadBestIcs} disabled={!analysis.best}>
              <Download size={17} />
              Vorschlag in Kalender
            </button>
          </aside>

          <div className="availability-board" aria-label="Kalender für Terminfindung">
            <div className="board-head">
              <div>
                <span>
                  <CalendarDays size={16} />
                  Steckbrett
                </span>
                <strong>{mode === 'range' ? formatRange(analysis.plan) : analysis.plan.year}</strong>
              </div>
              <div className="legend">
                <span className="legend-dot yes" /> Dabei
                <span className="legend-dot maybe" /> Vielleicht
                <span className="legend-dot no" /> Geht nicht
              </div>
            </div>
            <p className="board-help">
              {selected ? `${selected.name}: tap a day to cycle through yes, maybe, no, and open.` : 'Choose your slot first, then tap dates.'}
            </p>
            <CalendarFinder
              analysis={analysis}
              selectedPerson={selectedPerson}
              responses={state.responses[analysis.plan.id] || {}}
              onCycle={cycleResponse}
            />
          </div>
        </div>
      </section>

      <section className="activity-band">
        <div>
          <span>Letzte Bewegungen</span>
          {state.activity.length ? (
            state.activity.map((item) => <p key={item.id}>{item.text}</p>)
          ) : (
            <p>Noch nichts passiert.</p>
          )}
        </div>
        <button type="button" className="primary-action compact" onClick={shareToWhatsApp}>
          <Copy size={18} />
          Stand kopieren
        </button>
      </section>

      {toast && (
        <div className="toast" role="status" onAnimationEnd={() => setToast('')}>
          <Check size={16} />
          {toast}
        </div>
      )}
    </main>
  );
}

function CalendarFinder({ analysis, selectedPerson, responses, onCycle }) {
  const monthGroups = useMemo(() => groupOptionsByMonth(analysis.options), [analysis.options]);

  return (
    <div className="month-stack">
      {monthGroups.map((group) => (
        <section className="month-card" key={group.key}>
          <header>
            <h3>{group.label}</h3>
            <span>{group.options.length} Tage</span>
          </header>
          <div className="weekday-row" aria-hidden="true">
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="month-grid">
            {Array.from({ length: group.offset }).map((_, index) => (
              <span className="calendar-spacer" key={`blank-${group.key}-${index}`} />
            ))}
            {group.options.map((option) => {
              const currentResponse = selectedPerson ? (responses[option.date]?.[selectedPerson] || '') : '';
              return (
                <button
                  key={option.date}
                  type="button"
                  className={`calendar-day ${currentResponse || 'open'} ${analysis.best?.date === option.date && option.answered > 0 ? 'best' : ''}`}
                  onClick={() => onCycle(analysis.plan.id, option.date)}
                  aria-label={`${formatDate(option.date)} markieren`}
                >
                  <span className="socket-face" aria-hidden="true">
                    <span className="socket-hole" />
                    {currentResponse && <span className="peg-jack" />}
                  </span>
                  <span className="day-number">{dayNumber(option.date)}</span>
                  <span className="day-score">{option.yesCount}/{people.length}</span>
                  {analysis.best?.date === option.date && option.answered > 0 && <CalendarCheck size={13} />}
                  <span className="response-dots" aria-hidden="true">
                    {people.map((person) => (
                      <i key={person.id} className={responses[option.date]?.[person.id] || 'open'} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function groupOptionsByMonth(options) {
  const groups = new Map();
  options.forEach((option) => {
    const date = new Date(`${option.date}T12:00:00`);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!groups.has(key)) {
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1, 12);
      groups.set(key, {
        key,
        label: new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(firstDay),
        offset: (firstDay.getDay() + 6) % 7,
        options: [],
      });
    }
    groups.get(key).options.push(option);
  });
  return [...groups.values()];
}

function dayNumber(dateValue) {
  return String(new Date(`${dateValue}T12:00:00`).getDate());
}

function formatGroupName(groupId) {
  return String(groupId || 'Demo-Gruppe')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
