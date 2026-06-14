import { createDefaultState, defaultState, stateVersion } from './data.js';
import { normalizeState } from './calendarUtils.js';

export function createCalendarStore(groupId) {
  const localKey = `group-date-finder:${groupId}`;

  const store = {
    mode: 'api',
    async load() {
      try {
        const response = await fetch(`/api/state?groupId=${encodeURIComponent(groupId)}`);
        if (!response.ok) throw new Error(`Shared storage unavailable: ${response.status}`);
        const data = await response.json();
        const loaded = normalizeState(data.payload);
        this.mode = 'api';
        return loaded;
      } catch (error) {
        console.warn(error);
        this.mode = 'local';
        return loadLocal(localKey);
      }
    },
    async save(state) {
      const payload = normalizeState(state);
      if (this.mode === 'api') {
        const response = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ groupId, payload }),
        });
        if (!response.ok) throw new Error(`Shared save failed: ${response.status}`);
        return;
      }

      window.localStorage.setItem(localKey, JSON.stringify(payload));
    },
  };

  return store;
}

function loadLocal(localKey) {
  const saved = window.localStorage.getItem(localKey);
  if (!saved) return normalizeState(defaultState);
  const loaded = normalizeState(JSON.parse(saved));
  if (isFreshState(loaded)) return loaded;
  const freshState = createDefaultState();
  window.localStorage.setItem(localKey, JSON.stringify(normalizeState(freshState)));
  return normalizeState(freshState);
}

function isFreshState(state) {
  const activeYear = new Date().getFullYear();
  const planYear = state.plans?.[0]?.year;
  return state.version === stateVersion && planYear >= activeYear;
}
