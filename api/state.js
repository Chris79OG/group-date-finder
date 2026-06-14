import { createDefaultState, stateVersion } from '../src/data.js';
import { normalizeState } from '../src/calendarUtils.js';

const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export default async function handler(request, response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (!redisUrl || !redisToken) {
    response.status(503).json({ error: 'Gemeinsamer Speicher ist noch nicht eingerichtet.' });
    return;
  }

  const groupId = readGroupId(request);
  if (!groupId) {
    response.status(400).json({ error: 'Gruppenadresse fehlt.' });
    return;
  }

  const key = `group-date-finder:${groupId}`;

  try {
    if (request.method === 'GET') {
      const stored = await redisCommand('GET', key);
      if (!stored) {
        const freshState = createDefaultState();
        await redisCommand('SET', key, JSON.stringify(freshState));
        response.status(200).json({ payload: normalizeState(freshState) });
        return;
      }

      const loaded = normalizeState(JSON.parse(stored));
      if (isFreshState(loaded)) {
        response.status(200).json({ payload: loaded });
        return;
      }

      const freshState = createDefaultState();
      await redisCommand('SET', key, JSON.stringify(freshState));
      response.status(200).json({ payload: normalizeState(freshState) });
      return;
    }

    if (request.method === 'PUT') {
      const payload = normalizeState(request.body?.payload);
      await redisCommand('SET', key, JSON.stringify(payload));
      response.status(200).json({ payload });
      return;
    }

    response.setHeader('Allow', 'GET, PUT');
    response.status(405).json({ error: 'Methode nicht erlaubt.' });
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Gemeinsamer Speicher konnte nicht gelesen werden.' });
  }
}

function readGroupId(request) {
  if (request.method === 'PUT' && request.body?.groupId) return cleanGroupId(request.body.groupId);
  const rawUrl = new URL(request.url, 'https://group-date-finder.local');
  return cleanGroupId(rawUrl.searchParams.get('groupId'));
}

function cleanGroupId(value) {
  const cleaned = String(value || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(cleaned)) return '';
  return cleaned;
}

async function redisCommand(command, ...args) {
  const result = await fetch(redisUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${redisToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([command, ...args]),
  });

  if (!result.ok) {
    throw new Error(`Redis ${command} failed: ${result.status}`);
  }

  const data = await result.json();
  return data.result;
}

function isFreshState(state) {
  const activeYear = new Date().getFullYear();
  const planYear = state.plans?.[0]?.year;
  return state.version === stateVersion && planYear >= activeYear;
}
