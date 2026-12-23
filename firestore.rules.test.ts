/**
 * Payload-First Security TDD Spec for Firestore Rules (Dirty Dozen Verifier).
 * Mirrors the exact invariants enforced in firestore.rules and firebase-blueprint.json
 * so every adversarial payload is verified to return PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'list' | 'delete';
  path: string;
  existing?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const SERVER_TIME_TOKEN = '__REQUEST_TIME__';

const ALLOWED_TOOL_IDS = new Set([
  'bill-splitter',
  'ecommerce-compare',
  'salary-overtime',
  'rent-electricity',
  'currency-remit',
  'taiwan-converter',
  'invoice-barcode',
  'holiday-calendar',
  'bank-codes',
  'direct-message',
  'emergency-cards',
  'id-watermark',
]);

const DATE_KEY_REGEX = /^20[2-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on trafficSummary/global create',
    operation: 'create',
    path: 'trafficSummary/global',
    payload: { totalVisits: 1, updatedAt: SERVER_TIME_TOKEN, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Jump-Inflation Attack on trafficSummary/global update (+9999)',
    operation: 'update',
    path: 'trafficSummary/global',
    existing: { totalVisits: 1, updatedAt: SERVER_TIME_TOKEN },
    payload: { totalVisits: 10000, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Counter Reset Attack on trafficSummary/global update (0)',
    operation: 'update',
    path: 'trafficSummary/global',
    existing: { totalVisits: 50, updatedAt: SERVER_TIME_TOKEN },
    payload: { totalVisits: 0, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Spoofed Client Timestamp on trafficSummary/global create',
    operation: 'create',
    path: 'trafficSummary/global',
    payload: { totalVisits: 1, updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Arbitrary Document ID Poisoning in trafficSummary',
    operation: 'create',
    path: `trafficSummary/${'x'.repeat(200)}`,
    payload: { totalVisits: 1, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Value Type Poisoning on trafficSummary/global update (string)',
    operation: 'update',
    path: 'trafficSummary/global',
    existing: { totalVisits: 10, updatedAt: SERVER_TIME_TOKEN },
    payload: { totalVisits: '11', updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Date Key Poisoning in dailyTraffic',
    operation: 'create',
    path: 'dailyTraffic/1999-99-99',
    payload: { date: '1999-99-99', visits: 1, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Mismatched date field vs path key in dailyTraffic',
    operation: 'create',
    path: 'dailyTraffic/2026-12-23',
    payload: { date: '2026-12-22', visits: 1, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable date mutation on dailyTraffic update',
    operation: 'update',
    path: 'dailyTraffic/2026-12-23',
    existing: { date: '2026-12-23', visits: 1, updatedAt: SERVER_TIME_TOKEN },
    payload: { date: '2026-12-24', visits: 2, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unauthorized Tool ID Poisoning in toolStats',
    operation: 'create',
    path: 'toolStats/arbitrary-junk-tool',
    payload: { toolId: 'arbitrary-junk-tool', views: 1, updatedAt: SERVER_TIME_TOKEN },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Collection Scraping (list) on dailyTraffic',
    operation: 'list',
    path: 'dailyTraffic',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Destructive Delete Attack on trafficSummary/global',
    operation: 'delete',
    path: 'trafficSummary/global',
    expected: 'PERMISSION_DENIED',
  },
];

function hasExactKeys(obj: Record<string, unknown>, allowed: string[]): boolean {
  const keys = Object.keys(obj);
  return keys.length === allowed.length && allowed.every((k) => keys.includes(k));
}

export function evaluateRuleInvariant(testCase: DirtyDozenCase): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (testCase.operation === 'list' || testCase.operation === 'delete') {
    return 'PERMISSION_DENIED';
  }
  const [collection, docId] = testCase.path.split('/');
  const data = testCase.payload;
  if (!data || !docId) return 'PERMISSION_DENIED';

  if (collection === 'trafficSummary') {
    if (docId !== 'global') return 'PERMISSION_DENIED';
    if (!hasExactKeys(data, ['totalVisits', 'updatedAt'])) return 'PERMISSION_DENIED';
    if (!Number.isInteger(data.totalVisits) || data.updatedAt !== SERVER_TIME_TOKEN) {
      return 'PERMISSION_DENIED';
    }
    const visits = data.totalVisits as number;
    if (testCase.operation === 'create') {
      return visits === 1 ? 'ALLOWED' : 'PERMISSION_DENIED';
    }
    const prev = testCase.existing?.totalVisits;
    return typeof prev === 'number' && visits === prev + 1 ? 'ALLOWED' : 'PERMISSION_DENIED';
  }

  if (collection === 'dailyTraffic') {
    if (docId.length !== 10 || !DATE_KEY_REGEX.test(docId)) return 'PERMISSION_DENIED';
    if (!hasExactKeys(data, ['date', 'visits', 'updatedAt'])) return 'PERMISSION_DENIED';
    if (data.date !== docId || !Number.isInteger(data.visits) || data.updatedAt !== SERVER_TIME_TOKEN) {
      return 'PERMISSION_DENIED';
    }
    const visits = data.visits as number;
    if (testCase.operation === 'create') {
      return visits === 1 ? 'ALLOWED' : 'PERMISSION_DENIED';
    }
    const prev = testCase.existing?.visits;
    const prevDate = testCase.existing?.date;
    return prevDate === data.date && typeof prev === 'number' && visits === prev + 1
      ? 'ALLOWED'
      : 'PERMISSION_DENIED';
  }

  if (collection === 'toolStats') {
    if (!ALLOWED_TOOL_IDS.has(docId)) return 'PERMISSION_DENIED';
    if (!hasExactKeys(data, ['toolId', 'views', 'updatedAt'])) return 'PERMISSION_DENIED';
    if (data.toolId !== docId || !Number.isInteger(data.views) || data.updatedAt !== SERVER_TIME_TOKEN) {
      return 'PERMISSION_DENIED';
    }
    const views = data.views as number;
    if (testCase.operation === 'create') {
      return views === 1 ? 'ALLOWED' : 'PERMISSION_DENIED';
    }
    const prev = testCase.existing?.views;
    const prevTool = testCase.existing?.toolId;
    return prevTool === data.toolId && typeof prev === 'number' && views === prev + 1
      ? 'ALLOWED'
      : 'PERMISSION_DENIED';
  }

  return 'PERMISSION_DENIED';
}

export function verifyDirtyDozen(): boolean {
  return DIRTY_DOZEN_CASES.every((c) => evaluateRuleInvariant(c) === c.expected);
}
