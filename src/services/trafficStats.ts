import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { TOOL_CATALOG, ToolId } from '../data/toolsConfig';
import { db, handleFirestoreError, OperationType } from '../firebase';

// Verbatim validation constants synchronized with firebase-blueprint.json & firestore.rules
const DATE_KEY_PATTERN = /^20[2-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const TOOL_ID_PATTERN = /^[a-z0-9-]+$/;
const ALLOWED_TOOL_IDS = new Set<string>(TOOL_CATALOG.map((item) => item.id));

const VISIT_SESSION_KEY = 'tw_microtools_visit_counted_v1';
const TOOL_SESSION_KEY = 'tw_microtools_tool_counted_v1';
const CACHE_STORAGE_KEY = 'tw_microtools_traffic_cache_v1';
const DETAILS_CACHE_TTL_MS = 60_000;

export interface TrafficSummaryData {
  totalVisits: number;
  todayVisits: number;
  todayDateKey: string;
}

export interface DailyTrafficPoint {
  dateKey: string;
  shortLabel: string;
  visits: number;
  isToday: boolean;
}

export interface ToolRankingItem {
  toolId: ToolId;
  views: number;
}

export interface DetailedTrafficStats {
  totalVisits: number;
  todayVisits: number;
  last7DaysTotal: number;
  todayDateKey: string;
  dailySeries: DailyTrafficPoint[];
  toolRankings: ToolRankingItem[];
  fetchedAt: number;
}

interface CachedTrafficPayload {
  summary: TrafficSummaryData;
  details: DetailedTrafficStats | null;
}

let inFlightSiteVisit: Promise<TrafficSummaryData> | null = null;
const inFlightToolViews = new Set<string>();
let memoryDetailsCache: DetailedTrafficStats | null = null;

/**
 * Formats a Date into Asia/Taipei (UTC+8) YYYY-MM-DD key.
 */
export function getTaipeiDateKey(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (DATE_KEY_PATTERN.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to UTC+8 manual offset
  }
  const utcPlus8 = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const yyyy = utcPlus8.getUTCFullYear();
  const mm = String(utcPlus8.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utcPlus8.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getLastNDaysTaipei(days = 7): { dateKey: string; shortLabel: string; isToday: boolean }[] {
  const nowMs = Date.now();
  const todayKey = getTaipeiDateKey(new Date(nowMs));
  const result: { dateKey: string; shortLabel: string; isToday: boolean }[] = [];
  const seen = new Set<string>();

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(nowMs - offset * 86_400_000);
    const key = getTaipeiDateKey(d);
    if (!seen.has(key) && DATE_KEY_PATTERN.test(key)) {
      seen.add(key);
      result.push({
        dateKey: key,
        shortLabel: key.slice(5).replace('-', '/'),
        isToday: key === todayKey,
      });
    }
  }
  return result;
}

function isValidToolId(toolId: string): toolId is ToolId {
  return (
    toolId.length >= 1 &&
    toolId.length <= 32 &&
    TOOL_ID_PATTERN.test(toolId) &&
    ALLOWED_TOOL_IDS.has(toolId)
  );
}

function isOfflineOrNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

function readSafeInt(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return 0;
}

export function readCachedTraffic(): CachedTrafficPayload | null {
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTrafficPayload;
    if (!parsed || !parsed.summary || typeof parsed.summary.totalVisits !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedTraffic(partial: {
  summary?: TrafficSummaryData;
  details?: DetailedTrafficStats | null;
}): void {
  try {
    const existing = readCachedTraffic();
    const next: CachedTrafficPayload = {
      summary: partial.summary ?? existing?.summary ?? {
        totalVisits: 0,
        todayVisits: 0,
        todayDateKey: getTaipeiDateKey(),
      },
      details: partial.details !== undefined ? partial.details : (existing?.details ?? null),
    };
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function getSessionCountedDate(): string | null {
  try {
    return window.sessionStorage.getItem(VISIT_SESSION_KEY);
  } catch {
    return null;
  }
}

function setSessionCountedDate(dateKey: string): void {
  try {
    window.sessionStorage.setItem(VISIT_SESSION_KEY, dateKey);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

function getSessionCountedTools(): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(TOOL_SESSION_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore
  }
  return new Set();
}

function addSessionCountedTool(toolId: ToolId): void {
  try {
    const set = getSessionCountedTools();
    set.add(toolId);
    window.sessionStorage.setItem(TOOL_SESSION_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore
  }
}

/**
 * Records a site visit at most once per tab session (and per Taipei calendar day),
 * or performs a lightweight 2-doc read if already counted in this tab session.
 */
export async function recordOrLoadSiteVisit(): Promise<TrafficSummaryData> {
  if (inFlightSiteVisit) {
    return inFlightSiteVisit;
  }

  const run = async (): Promise<TrafficSummaryData> => {
    const todayDateKey = getTaipeiDateKey();
    if (!DATE_KEY_PATTERN.test(todayDateKey)) {
      return { totalVisits: 0, todayVisits: 0, todayDateKey };
    }

    const globalRef = doc(db, 'trafficSummary', 'global');
    const dailyRef = doc(db, 'dailyTraffic', todayDateKey);
    const alreadyCountedToday = getSessionCountedDate() === todayDateKey;

    if (alreadyCountedToday) {
      try {
        const [globalSnap, dailySnap] = await Promise.all([getDoc(globalRef), getDoc(dailyRef)]);
        const summary: TrafficSummaryData = {
          totalVisits: globalSnap.exists() ? readSafeInt(globalSnap.data().totalVisits) : 0,
          todayVisits: dailySnap.exists() ? readSafeInt(dailySnap.data().visits) : 0,
          todayDateKey,
        };
        writeCachedTraffic({ summary });
        return summary;
      } catch (error) {
        if (isOfflineOrNetworkError(error)) {
          throw error;
        }
        handleFirestoreError(error, OperationType.GET, `trafficSummary/global & dailyTraffic/${todayDateKey}`);
      }
    }

    try {
      const result = await runTransaction(db, async (tx) => {
        const [globalSnap, dailySnap] = await Promise.all([tx.get(globalRef), tx.get(dailyRef)]);

        let nextTotal = 1;
        if (!globalSnap.exists()) {
          tx.set(globalRef, {
            totalVisits: 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          const prevTotal = readSafeInt(globalSnap.data().totalVisits);
          nextTotal = prevTotal + 1;
          tx.update(globalRef, {
            totalVisits: nextTotal,
            updatedAt: serverTimestamp(),
          });
        }

        let nextToday = 1;
        if (!dailySnap.exists()) {
          tx.set(dailyRef, {
            date: todayDateKey,
            visits: 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          const prevToday = readSafeInt(dailySnap.data().visits);
          nextToday = prevToday + 1;
          tx.update(dailyRef, {
            visits: nextToday,
            updatedAt: serverTimestamp(),
          });
        }

        return {
          totalVisits: nextTotal,
          todayVisits: nextToday,
          todayDateKey,
        };
      });

      setSessionCountedDate(todayDateKey);
      writeCachedTraffic({ summary: result });
      // Invalidate stale detailed cache so modal reflects the fresh visit
      memoryDetailsCache = null;
      return result;
    } catch (error) {
      if (isOfflineOrNetworkError(error)) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, `trafficSummary/global & dailyTraffic/${todayDateKey}`);
    }
  };

  inFlightSiteVisit = run().finally(() => {
    inFlightSiteVisit = null;
  });

  return inFlightSiteVisit;
}

/**
 * Atomically increments a tool's popularity counter at most once per tab session.
 */
export async function recordToolView(toolId: ToolId): Promise<void> {
  if (!isValidToolId(toolId)) return;

  const countedTools = getSessionCountedTools();
  if (countedTools.has(toolId) || inFlightToolViews.has(toolId)) {
    return;
  }

  inFlightToolViews.add(toolId);
  const toolPath = `toolStats/${toolId}`;
  const toolRef = doc(db, 'toolStats', toolId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(toolRef);
      if (!snap.exists()) {
        tx.set(toolRef, {
          toolId,
          views: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const prevViews = readSafeInt(snap.data().views);
        tx.update(toolRef, {
          views: prevViews + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
    addSessionCountedTool(toolId);
    memoryDetailsCache = null;
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, toolPath);
  } finally {
    inFlightToolViews.delete(toolId);
  }
}

/**
 * Loads detailed 7-day trend & 12-tool rankings via deterministic direct getDoc reads (zero list queries).
 */
export async function fetchDetailedTrafficStats(forceRefresh = false): Promise<DetailedTrafficStats> {
  const now = Date.now();
  if (!forceRefresh && memoryDetailsCache && now - memoryDetailsCache.fetchedAt < DETAILS_CACHE_TTL_MS) {
    return memoryDetailsCache;
  }

  const days = getLastNDaysTaipei(7);
  const todayDateKey = days[days.length - 1]?.dateKey ?? getTaipeiDateKey();
  const toolIds = TOOL_CATALOG.map((item) => item.id);

  try {
    const [globalSnap, dailySnaps, toolSnaps] = await Promise.all([
      getDoc(doc(db, 'trafficSummary', 'global')),
      Promise.all(days.map((d) => getDoc(doc(db, 'dailyTraffic', d.dateKey)))),
      Promise.all(toolIds.map((id) => getDoc(doc(db, 'toolStats', id)))),
    ]);

    const dailySeries: DailyTrafficPoint[] = days.map((day, idx) => {
      const snap = dailySnaps[idx];
      const visits = snap && snap.exists() ? readSafeInt(snap.data().visits) : 0;
      return {
        dateKey: day.dateKey,
        shortLabel: day.shortLabel,
        visits,
        isToday: day.isToday,
      };
    });

    const todayPoint = dailySeries.find((item) => item.isToday);
    const todayVisits = todayPoint ? todayPoint.visits : 0;
    const last7DaysTotal = dailySeries.reduce((acc, item) => acc + item.visits, 0);
    const totalVisits = Math.max(
      globalSnap.exists() ? readSafeInt(globalSnap.data().totalVisits) : 0,
      last7DaysTotal
    );

    const toolRankings: ToolRankingItem[] = toolIds
      .map((toolId, idx) => {
        const snap = toolSnaps[idx];
        const views = snap && snap.exists() ? readSafeInt(snap.data().views) : 0;
        return { toolId, views };
      })
      .sort((a, b) => b.views - a.views);

    const details: DetailedTrafficStats = {
      totalVisits,
      todayVisits,
      last7DaysTotal,
      todayDateKey,
      dailySeries,
      toolRankings,
      fetchedAt: now,
    };

    memoryDetailsCache = details;
    writeCachedTraffic({
      summary: { totalVisits, todayVisits, todayDateKey },
      details,
    });

    return details;
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, 'trafficSummary/global, dailyTraffic/*, toolStats/*');
  }
}
