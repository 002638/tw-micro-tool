# Firestore Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants

1. **Zero PII Storage**: No user emails, names, IP addresses, device fingerprints, or account profiles are stored anywhere in Firestore. All three collections store purely anonymous aggregate counters.
2. **Global Counter Singleton (`trafficSummary/global`)**:
   - Only `summaryId == 'global'` may be read, created, or updated.
   - `totalVisits` MUST be an integer starting at `1` on create and incrementing by strictly `+1` (`incoming().totalVisits == existing().totalVisits + 1`) on update, bounded to `<= 1000000000`.
   - `updatedAt` MUST strictly equal `request.time`.
   - No list queries (`allow list: if false`) and no deletes (`allow delete: if false`).
3. **Daily Traffic Counter (`dailyTraffic/{dateKey}`)**:
   - `dateKey` MUST match `^20[2-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$` and have exact length `10`.
   - `date` MUST equal `dateKey`, is immutable after creation (`incoming().date == existing().date`), and `visits` MUST start at `1` and increment by strictly `+1`.
   - `updatedAt` MUST strictly equal `request.time`.
   - No list queries (`allow list: if false`) and no deletes (`allow delete: if false`).
4. **Tool Popularity Counter (`toolStats/{toolId}`)**:
   - `toolId` MUST belong to the strict 12-item allowlist matching `TOOL_CATALOG` in `src/data/toolsConfig.ts`.
   - `incoming().toolId` MUST equal the path `{toolId}` and is immutable after creation.
   - `views` MUST start at `1` and increment by strictly `+1`.
   - `updatedAt` MUST strictly equal `request.time`.
   - No list queries (`allow list: if false`) and no deletes (`allow delete: if false`).
5. **Default Deny Catch-All**: All other paths are unconditionally denied (`allow read, write: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Shadow Field Injection on `trafficSummary/global` create**:
   `{ "totalVisits": 1, "updatedAt": "<SERVER_TIMESTAMP>", "isAdmin": true }`
2. **Jump-Inflation Attack on `trafficSummary/global` update (+9999 instead of +1)**:
   `{ "totalVisits": 10000, "updatedAt": "<SERVER_TIMESTAMP>" }`
3. **Counter Reset / Decrement Attack on `trafficSummary/global` update (0 or negative)**:
   `{ "totalVisits": 0, "updatedAt": "<SERVER_TIMESTAMP>" }`
4. **Backdated / Spoofed Client Timestamp on `trafficSummary/global` create**:
   `{ "totalVisits": 1, "updatedAt": "2020-01-01T00:00:00Z" }`
5. **Arbitrary Document ID Poisoning in `trafficSummary/{badId}`**:
   Path: `/trafficSummary/fake_global_1500_chars...` with `{ "totalVisits": 1, "updatedAt": "<SERVER_TIMESTAMP>" }`
6. **Value Type Poisoning on `trafficSummary/global` update (string/float instead of int)**:
   `{ "totalVisits": "999999", "updatedAt": "<SERVER_TIMESTAMP>" }`
7. **Invalid Date Key Poisoning in `dailyTraffic/{badDate}`**:
   Path: `/dailyTraffic/1999-99-99` with `{ "date": "1999-99-99", "visits": 1, "updatedAt": "<SERVER_TIMESTAMP>" }`
8. **Mismatched `date` Field vs Path Key in `dailyTraffic/2026-12-23`**:
   `{ "date": "2026-12-22", "visits": 1, "updatedAt": "<SERVER_TIMESTAMP>" }`
9. **Immutable Field Mutation (`date` change) on `dailyTraffic/2026-12-23` update**:
   `{ "date": "2026-12-24", "visits": 2, "updatedAt": "<SERVER_TIMESTAMP>" }`
10. **Unauthorized Tool ID Poisoning in `toolStats/arbitrary-junk-tool`**:
    `{ "toolId": "arbitrary-junk-tool", "views": 1, "updatedAt": "<SERVER_TIMESTAMP>" }`
11. **Collection Scraping (`list` query) on `dailyTraffic` or `toolStats`**:
    `getDocs(collection(db, 'dailyTraffic'))` / `getDocs(collection(db, 'toolStats'))`
12. **Destructive Delete Attack on any counter document**:
    `deleteDoc(doc(db, 'trafficSummary', 'global'))` / `deleteDoc(doc(db, 'toolStats', 'bill-splitter'))`

## 3. Relationship Mapping (Phase 2)

- All three collections are independent top-level anonymous counter documents with deterministic IDs (`global`, `YYYY-MM-DD`, and the 12 allowlisted `toolId`s).
- No subcollections exist; no relational user-to-resource ownership is needed because zero user PII or user-owned records are stored.
- Client reads use direct `getDoc` on known deterministic IDs only (never `getDocs` collection scans), enforcing quota efficiency and preventing collection scraping.
