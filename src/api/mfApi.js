import { getSchemeFromDB, saveSchemeToDB } from './db.js';
import { parseDDMMYYYY, toInputDateFormat } from '../utils/dateUtils.js';

const BASE_URL = 'https://api.mfapi.in';
const memoryCache = new Map();

// AMFI publishes NAVs once a day (often late night / early morning); keep online cache short
// and invalidate across calendar-day boundaries so yesterday's pre-update cache is never reused today.
const NAV_CACHE_TTL_MS = 30 * 60 * 1000;

// Rate-limit config for api.mfapi.in (nginx returns 503 on concurrent/burst requests)
export const MF_SYNC_CONFIG = {
  concurrency: 1,
  delayBetweenMs: 450,
  maxRetries: 4,
  retryBaseDelayMs: 1200
};

// Shared sequential queue so concurrent callers (Sync + CSV import) never collide on api.mfapi.in
let networkQueue = Promise.resolve();
let lastNetworkCallAt = 0;

function enqueueNetworkFetch(fn) {
  const run = networkQueue.then(async () => {
    const waitMs = MF_SYNC_CONFIG.delayBetweenMs - (Date.now() - lastNetworkCallAt);
    if (waitMs > 0) {
      await new Promise(r => setTimeout(r, waitMs));
    }
    try {
      return await fn();
    } finally {
      lastNetworkCallAt = Date.now();
    }
  });
  networkQueue = run.catch(() => {});
  return run;
}

function isFresh(updatedAt) {
  if (!updatedAt) return false;
  const savedDate = new Date(updatedAt);
  const savedAt = savedDate.getTime();
  if (!(savedAt > 0)) return false;
  const now = new Date();
  const sameDay = savedDate.toDateString() === now.toDateString();
  return sameDay && (now.getTime() - savedAt < NAV_CACHE_TTL_MS);
}

/**
 * Search mutual fund schemes by name
 */
export async function searchSchemes(query) {
  if (!query || query.trim().length < 2) return [];
  const cacheKey = `search_${query.trim().toLowerCase()}`;
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  try {
    const res = await fetch(`${BASE_URL}/mf/search?q=${encodeURIComponent(query.trim())}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    memoryCache.set(cacheKey, data);
    return data;
  } catch (err) {
    console.warn('Network search failed or offline:', err);
    return [];
  }
}

/**
 * Reads a scheme strictly from memory or IndexedDB without making any network call
 */
export async function getCachedSchemeOnly(schemeCode) {
  if (!schemeCode) return null;
  const code = parseInt(schemeCode, 10);
  const cacheKey = `scheme_${code}`;
  if (memoryCache.has(cacheKey)) return memoryCache.get(cacheKey);

  const dbCached = await getSchemeFromDB(code);
  if (dbCached && dbCached.data && dbCached.data.length > 0) {
    const copy = {
      meta: dbCached.meta,
      data: dbCached.data,
      status: 'SUCCESS',
      isOfflineCopy: true,
      updatedAt: dbCached.updatedAt
    };
    memoryCache.set(cacheKey, copy);
    return copy;
  }
  return null;
}

function mergeNavDataNewestFirst(existingList = [], incomingList = []) {
  const byDate = new Map();
  existingList.forEach(item => {
    if (item?.date && item?.nav) byDate.set(item.date, item);
  });
  incomingList.forEach(item => {
    if (item?.date && item?.nav) byDate.set(item.date, item);
  });
  return Array.from(byDate.values()).sort((a, b) => {
    const ta = parseDDMMYYYY(a.date)?.getTime() || 0;
    const tb = parseDDMMYYYY(b.date)?.getTime() || 0;
    return tb - ta;
  });
}

/**
 * Get Scheme details with IndexedDB Offline Fallback
 * @param {number} schemeCode
 * @param {boolean} forceSync If true, bypasses cache and fetches fresh data from API
 * @param {object} [options] { days?: number | 'ALL' }
 */
export async function getSchemeDetails(schemeCode, forceSync = false, options = {}) {
  if (!schemeCode) return null;
  const code = parseInt(schemeCode, 10);

  const cacheKey = `scheme_${code}`;

  // Check memory cache first
  if (!forceSync && memoryCache.has(cacheKey) && isFresh(memoryCache.get(cacheKey).updatedAt)) {
    return memoryCache.get(cacheKey);
  }

  // Check IndexedDB cache if not forcing sync
  const dbCached = await getSchemeFromDB(code);
  const offlineCopy = dbCached && dbCached.data && dbCached.data.length > 0
    ? {
        meta: dbCached.meta,
        data: dbCached.data,
        status: 'SUCCESS',
        isOfflineCopy: true,
        updatedAt: dbCached.updatedAt
      }
    : null;

  if (!forceSync && offlineCopy && (isFresh(offlineCopy.updatedAt) || !navigator.onLine)) {
    memoryCache.set(cacheKey, offlineCopy);
    return offlineCopy;
  }

  // Only use incremental date-range fetch when we already have cached history and days !== 'ALL'
  const usePartialDays = Number(options.days) > 0 && offlineCopy && offlineCopy.data.length > 0;
  let queryRange = '';
  if (usePartialDays) {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - Number(options.days));
    queryRange = `startDate=${toInputDateFormat(start)}&endDate=${toInputDateFormat(end)}&`;
  }

  // Fetch live network data through the shared sequential rate-limited queue
  try {
    const result = await enqueueNetworkFetch(async () => {
      for (let attempt = 0; attempt <= MF_SYNC_CONFIG.maxRetries; attempt++) {
        try {
          // Query param bypasses api.mfapi.in's nginx cache which occasionally omits Access-Control-Allow-Origin: * on HITs
          const res = await fetch(`${BASE_URL}/mf/${code}?${queryRange}_=${Date.now()}`, { cache: 'no-store' });
          if ((res.status === 503 || res.status === 429) && attempt < MF_SYNC_CONFIG.maxRetries) {
            await new Promise(r => setTimeout(r, MF_SYNC_CONFIG.retryBaseDelayMs * (attempt + 1)));
            continue;
          }
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          const data = await res.json();

          if (data && data.status === 'SUCCESS' && Array.isArray(data.data)) {
            const mergedData = usePartialDays
              ? mergeNavDataNewestFirst(offlineCopy.data, data.data)
              : data.data;
            if (mergedData.length > 0) {
              const fresh = {
                meta: data.meta || offlineCopy?.meta,
                data: mergedData,
                status: 'SUCCESS',
                updatedAt: new Date().toISOString()
              };
              await saveSchemeToDB(code, fresh);
              memoryCache.set(cacheKey, fresh);
              return fresh;
            }
          }
          return null;
        } catch (err) {
          if (attempt === MF_SYNC_CONFIG.maxRetries) throw err;
          await new Promise(r => setTimeout(r, MF_SYNC_CONFIG.retryBaseDelayMs * (attempt + 1)));
        }
      }
      return null;
    });
    if (result) return result;
  } catch (err) {
    console.warn(`Network fetch failed for scheme ${code}, using IndexedDB fallback...`, err);
  }

  // Fallback to the stale IndexedDB copy if the network fails, is offline, or returns nothing usable
  return offlineCopy;
}

/**
 * Fetches multiple schemes gently according to MF_SYNC_CONFIG with optional progress callback
 */
export async function fetchSchemesThrottled(schemeCodes = [], forceSync = false, options = {}) {
  const uniqueCodes = [...new Set(schemeCodes.map(c => parseInt(c, 10)).filter(Boolean))];
  const results = {};
  if (uniqueCodes.length === 0) return results;

  const total = uniqueCodes.length;
  let completed = 0;
  const { onProgress, days } = options;

  for (const code of uniqueCodes) {
    if (onProgress) onProgress({ completed, total, currentCode: code });
    const details = await getSchemeDetails(code, forceSync, { days });
    if (details) results[code] = details;
    completed++;
    if (onProgress) onProgress({ completed, total, currentCode: code });
  }

  return results;
}
