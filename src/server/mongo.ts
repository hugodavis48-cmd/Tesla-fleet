// MOCKED — in-memory/local JSON fallback for AI Studio container runtime (direct DB TCP blocked)

export interface MongoStatusSnapshot {
  configured: boolean;
  connected: boolean;
  dbName: string;
  hostPreview: string;
  mode: 'mongodb' | 'local_json_fallback';
  lastConnectedAt: string | null;
  lastError: string | null;
  collectionCounts: Record<string, number>;
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeRecordKey(key: string): boolean {
  return (
    typeof key === 'string' &&
    key.length > 0 &&
    key.length <= 128 &&
    !UNSAFE_KEYS.has(key) &&
    /^[a-zA-Z0-9_.-]+$/.test(key)
  );
}

export function isMongoConnected(): boolean {
  return false;
}

export async function getMongoStatus(): Promise<MongoStatusSnapshot> {
  const dbName = (process.env.MONGODB_DB_NAME || 'apex_tesla_hub').trim() || 'apex_tesla_hub';
  const configured = Boolean((process.env.MONGODB_URI || '').trim());
  return {
    configured,
    connected: false,
    dbName,
    hostPreview: 'local_json_fallback',
    mode: 'local_json_fallback',
    lastConnectedAt: null,
    lastError: configured
      ? 'MongoDB mocked in AI Studio runtime; using local JSON persistence fallback.'
      : null,
    collectionCounts: {},
  };
}

export async function loadFullStateFromMongo(): Promise<Record<string, any> | null> {
  return null;
}

export async function syncFullSnapshotToMongoNow(_snapshot: Record<string, any>): Promise<boolean> {
  return false;
}

export function syncStatePatchToMongo(_patch: Record<string, unknown>): void {
  // No-op in local JSON fallback mode
}

export async function exportAllMongoCollections(): Promise<Record<string, any[]> | null> {
  return null;
}

export async function closeMongoConnection(): Promise<void> {
  // No-op in local JSON fallback mode
}

export async function syncOrHydrateAuthWithMongo(opts: {
  usersMap: Map<string, any>;
  sessionsMap: Map<string, any>;
}): Promise<{ source: 'mongo' | 'local'; userCount: number; sessionCount: number }> {
  return {
    source: 'local',
    userCount: opts.usersMap.size,
    sessionCount: opts.sessionsMap.size,
  };
}

export async function upsertUserInMongo(_user: any): Promise<void> {
  // No-op in local JSON fallback mode
}

export async function deleteUserInMongo(_email: string): Promise<void> {
  // No-op in local JSON fallback mode
}

export async function upsertSessionInMongo(_session: any): Promise<void> {
  // No-op in local JSON fallback mode
}

export async function revokeUserSessionsInMongo(
  _userId: string,
  _exceptSessionId?: string
): Promise<void> {
  // No-op in local JSON fallback mode
}
