import { MongoClient, type Db, type Collection, type Document } from 'mongodb';

export const MONGO_COLLECTION_NAMES = {
  users: 'users',
  sessions: 'sessions',
  depositRequests: 'deposit_requests',
  depositRecords: 'deposit_records',
  transactionAudits: 'transaction_audits',
  investments: 'investments',
  investmentActivities: 'investment_activities',
  blogPosts: 'blog_posts',
  wonPrizes: 'won_prizes',
  userNotifications: 'user_notifications',
  newsletterSubscribers: 'newsletter_subscribers',
  siteState: 'site_state',
} as const;

export interface MongoStatusInfo {
  configured: boolean;
  connected: boolean;
  dbName: string;
  hostPreview: string;
  mode: 'mongodb' | 'local_json_fallback';
  lastConnectedAt: string | null;
  lastError: string | null;
  collectionCounts: Record<string, number>;
}

let client: MongoClient | null = null;
let dbInstance: Db | null = null;
let lastConnectedAt: string | null = null;
let lastError: string | null = null;
let connectPromise: Promise<Db | null> | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function getConfiguredUri(): string {
  return String(process.env.MONGODB_URI || '').trim();
}

function getConfiguredDbName(): string {
  const explicit = String(process.env.MONGODB_DB_NAME || '').trim();
  if (explicit) return explicit;
  const uri = getConfiguredUri();
  if (uri) {
    try {
      const match = uri.match(/mongodb(?:\+srv)?:\/\/[^/]+\/([^?/#]+)/i);
      if (match?.[1]) {
        return decodeURIComponent(match[1]);
      }
    } catch {
      // fall back to default name
    }
  }
  return 'apex_tesla_hub';
}

export function maskMongoUri(uri: string): string {
  if (!uri) return 'Not configured';
  try {
    const withoutCreds = uri.replace(/\/\/([^:@/]+):([^@/]+)@/i, '//***:***@');
    return withoutCreds.slice(0, 90);
  } catch {
    return 'Configured (hidden)';
  }
}

export function isSafeRecordKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  if (key.startsWith('$') || key.includes('.')) return false;
  if (key === '__proto__' || key === 'constructor' || key === 'prototype') return false;
  return true;
}

function stripMongoInternalFields<T extends Record<string, any>>(doc: T): Omit<T, '_id'> {
  const { _id, ...rest } = doc as Record<string, any>;
  return rest as Omit<T, '_id'>;
}

function sanitizeForMongo<T>(val: T): T {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForMongo(item)) as unknown as T;
  }
  if (val instanceof Date) return val;
  if (typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, any>)) {
      if (v === undefined) continue;
      if (k === '_id') continue;
      if (!isSafeRecordKey(k)) continue;
      out[k] = sanitizeForMongo(v);
    }
    return out as T;
  }
  return val;
}

export function isMongoConnected(): boolean {
  return Boolean(dbInstance);
}

export function getMongoDb(): Db | null {
  return dbInstance;
}

export function getCollection<T extends Document = Document>(name: string): Collection<T> | null {
  if (!dbInstance) return null;
  return dbInstance.collection<T>(name);
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection(MONGO_COLLECTION_NAMES.users).createIndex({ email: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.users).createIndex({ id: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.users).createIndex({ referralCode: 1 }),
    db.collection(MONGO_COLLECTION_NAMES.sessions).createIndex({ token: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.sessions).createIndex({ userId: 1 }),
    db
      .collection(MONGO_COLLECTION_NAMES.sessions)
      .createIndex({ expiresAtDate: 1 }, { expireAfterSeconds: 0 }),
    db.collection(MONGO_COLLECTION_NAMES.depositRequests).createIndex({ id: 1 }, { unique: true }),
    db
      .collection(MONGO_COLLECTION_NAMES.depositRequests)
      .createIndex({ userId: 1, status: 1, submittedAt: -1 }),
    db.collection(MONGO_COLLECTION_NAMES.depositRecords).createIndex({ id: 1 }, { unique: true }),
    db
      .collection(MONGO_COLLECTION_NAMES.depositRecords)
      .createIndex({ userId: 1, status: 1, createdAt: -1 }),
    db.collection(MONGO_COLLECTION_NAMES.transactionAudits).createIndex({ id: 1 }, { unique: true }),
    db
      .collection(MONGO_COLLECTION_NAMES.transactionAudits)
      .createIndex({ userId: 1, createdAt: -1 }),
    db.collection(MONGO_COLLECTION_NAMES.investments).createIndex({ id: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.investments).createIndex({ userId: 1, status: 1 }),
    db
      .collection(MONGO_COLLECTION_NAMES.investmentActivities)
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection(MONGO_COLLECTION_NAMES.investmentActivities)
      .createIndex({ createdAt: -1 }),
    db.collection(MONGO_COLLECTION_NAMES.blogPosts).createIndex({ id: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.blogPosts).createIndex({ slug: 1 }),
    db.collection(MONGO_COLLECTION_NAMES.blogPosts).createIndex({ status: 1, publishedAt: -1 }),
    db.collection(MONGO_COLLECTION_NAMES.wonPrizes).createIndex({ id: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.wonPrizes).createIndex({ userId: 1 }),
    db.collection(MONGO_COLLECTION_NAMES.userNotifications).createIndex({ id: 1 }, { unique: true }),
    db
      .collection(MONGO_COLLECTION_NAMES.userNotifications)
      .createIndex({ userId: 1, createdAt: -1 }),
    db
      .collection(MONGO_COLLECTION_NAMES.newsletterSubscribers)
      .createIndex({ email: 1 }, { unique: true }),
    db.collection(MONGO_COLLECTION_NAMES.siteState).createIndex({ key: 1 }, { unique: true }),
  ]);
}

export async function connectMongo(): Promise<Db | null> {
  if (dbInstance) return dbInstance;
  const uri = getConfiguredUri();
  if (!uri) {
    lastError = null;
    return null;
  }
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    try {
      const dbName = getConfiguredDbName();
      const nextClient = new MongoClient(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 8000,
        maxPoolSize: 15,
      });
      await nextClient.connect();
      const db = nextClient.db(dbName);
      await db.command({ ping: 1 });
      await ensureIndexes(db);

      client = nextClient;
      dbInstance = db;
      lastConnectedAt = new Date().toISOString();
      lastError = null;
      console.log(`[MongoDB] Connected cleanly to database "${dbName}" (${maskMongoUri(uri)}).`);
      return db;
    } catch (err: any) {
      lastError = err?.message || 'Failed to connect to MongoDB.';
      console.warn(
        `[MongoDB] Connection unavailable (${lastError}). Running with local JSON fallback persistence.`
      );
      dbInstance = null;
      client = null;
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export async function closeMongoConnection(): Promise<void> {
  try {
    await writeQueue;
    if (client) {
      await client.close();
    }
  } catch {
    // ignore close errors
  } finally {
    client = null;
    dbInstance = null;
  }
}

export function enqueueMongoWrite(label: string, fn: (db: Db) => Promise<void>): void {
  if (!dbInstance) return;
  const targetDb = dbInstance;
  writeQueue = writeQueue
    .then(() => fn(targetDb))
    .catch((err: any) => {
      console.warn(`[MongoDB] Write error (${label}):`, err?.message || err);
    });
}

// ---------------------------------------------------------------------------
// Auth & Session Persistence Helpers
// ---------------------------------------------------------------------------

export async function upsertUserInMongo(user: Record<string, any>): Promise<void> {
  if (!user?.email) return;
  const normalizedEmail = String(user.email).trim().toLowerCase();
  const payload = sanitizeForMongo({ ...user, email: normalizedEmail });
  enqueueMongoWrite('upsertUser', async (db) => {
    await db
      .collection(MONGO_COLLECTION_NAMES.users)
      .updateOne({ email: normalizedEmail }, { $set: payload }, { upsert: true });
  });
}

export async function deleteUserInMongo(email: string): Promise<void> {
  if (!email) return;
  const normalizedEmail = String(email).trim().toLowerCase();
  enqueueMongoWrite('deleteUser', async (db) => {
    await db.collection(MONGO_COLLECTION_NAMES.users).deleteOne({ email: normalizedEmail });
  });
}

export async function upsertSessionInMongo(session: Record<string, any>): Promise<void> {
  if (!session?.token) return;
  const expiresAtDate = session.expiresAt ? new Date(session.expiresAt) : new Date(Date.now() + 7 * 86400000);
  const payload = sanitizeForMongo({
    ...session,
    expiresAtDate: Number.isNaN(expiresAtDate.getTime())
      ? new Date(Date.now() + 7 * 86400000)
      : expiresAtDate,
  });
  enqueueMongoWrite('upsertSession', async (db) => {
    await db
      .collection(MONGO_COLLECTION_NAMES.sessions)
      .updateOne({ token: String(session.token) }, { $set: payload }, { upsert: true });
  });
}

export async function revokeUserSessionsInMongo(
  userId: string,
  exceptSessionId?: string
): Promise<void> {
  if (!userId) return;
  enqueueMongoWrite('revokeUserSessions', async (db) => {
    const filter: Record<string, any> = { userId: String(userId), status: 'active' };
    if (exceptSessionId) {
      filter.id = { $ne: String(exceptSessionId) };
    }
    await db
      .collection(MONGO_COLLECTION_NAMES.sessions)
      .updateMany(filter, { $set: { status: 'revoked' } });
  });
}

export async function syncOrHydrateAuthWithMongo(params: {
  usersMap: Map<string, any>;
  sessionsMap: Map<string, any>;
}): Promise<{ source: 'mongo' | 'seeded_from_local' | 'local'; userCount: number; sessionCount: number }> {
  const db = await connectMongo();
  if (!db) {
    return {
      source: 'local',
      userCount: params.usersMap.size,
      sessionCount: params.sessionsMap.size,
    };
  }

  const usersCol = db.collection(MONGO_COLLECTION_NAMES.users);
  const sessionsCol = db.collection(MONGO_COLLECTION_NAMES.sessions);
  const existingUserCount = await usersCol.countDocuments();

  if (existingUserCount === 0) {
    // Migrate local users & sessions into MongoDB on first connect
    const usersToInsert = Array.from(params.usersMap.values()).map((u) =>
      sanitizeForMongo({ ...u, email: String(u.email).trim().toLowerCase() })
    );
    if (usersToInsert.length > 0) {
      await usersCol.bulkWrite(
        usersToInsert.map((u) => ({
          updateOne: {
            filter: { email: u.email },
            update: { $set: u },
            upsert: true,
          },
        }))
      );
    }

    const now = Date.now();
    const activeSessions = Array.from(params.sessionsMap.values())
      .filter((s) => s && s.token && s.status === 'active' && new Date(s.expiresAt).getTime() > now)
      .map((s) =>
        sanitizeForMongo({
          ...s,
          expiresAtDate: new Date(s.expiresAt),
        })
      );
    if (activeSessions.length > 0) {
      await sessionsCol.bulkWrite(
        activeSessions.map((s) => ({
          updateOne: {
            filter: { token: s.token },
            update: { $set: s },
            upsert: true,
          },
        }))
      );
    }

    return {
      source: 'seeded_from_local',
      userCount: usersToInsert.length,
      sessionCount: activeSessions.length,
    };
  }

  // Hydrate memory from MongoDB as authoritative store
  const mongoUsers = await usersCol.find({}).toArray();
  params.usersMap.clear();
  for (const doc of mongoUsers) {
    const clean = stripMongoInternalFields(doc);
    if (clean.email) {
      params.usersMap.set(String(clean.email).toLowerCase(), clean);
    }
  }

  const now = Date.now();
  const mongoSessions = await sessionsCol.find({ status: 'active' }).toArray();
  params.sessionsMap.clear();
  for (const doc of mongoSessions) {
    const { expiresAtDate: _expDate, ...clean } = stripMongoInternalFields(doc) as Record<string, any>;
    if (clean.token && new Date(clean.expiresAt).getTime() > now) {
      params.sessionsMap.set(String(clean.token), clean);
    }
  }

  return {
    source: 'mongo',
    userCount: params.usersMap.size,
    sessionCount: params.sessionsMap.size,
  };
}

// ---------------------------------------------------------------------------
// Normalized Server State & Ledger Sync Helpers
// ---------------------------------------------------------------------------

async function replaceCollectionByKey(
  db: Db,
  collectionName: string,
  items: any[],
  keyField: 'id' | 'email'
): Promise<void> {
  const col = db.collection(collectionName);
  const validItems = (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item[keyField] === 'string' && item[keyField].trim().length > 0)
    .map((item) => {
      const sanitized = sanitizeForMongo(item);
      if (keyField === 'email') {
        sanitized.email = String(sanitized.email).trim().toLowerCase();
      }
      return sanitized;
    });

  if (validItems.length > 0) {
    await col.bulkWrite(
      validItems.map((doc) => ({
        updateOne: {
          filter: { [keyField]: doc[keyField] },
          update: { $set: doc },
          upsert: true,
        },
      }))
    );
  }

  const activeKeys = validItems.map((item) => item[keyField]);
  if (activeKeys.length > 0) {
    await col.deleteMany({ [keyField]: { $nin: activeKeys } });
  } else {
    await col.deleteMany({});
  }
}

async function replaceDepositRecordsCollection(
  db: Db,
  depositRecordsByUid: Record<string, any[]>
): Promise<void> {
  const flat: any[] = [];
  if (depositRecordsByUid && typeof depositRecordsByUid === 'object') {
    for (const [uid, list] of Object.entries(depositRecordsByUid)) {
      if (!Array.isArray(list)) continue;
      for (const rec of list) {
        if (rec && rec.id) {
          flat.push({ ...rec, userId: rec.userId || uid });
        }
      }
    }
  }
  await replaceCollectionByKey(db, MONGO_COLLECTION_NAMES.depositRecords, flat, 'id');
}

const SPECIAL_STATE_COLLECTION_KEYS = new Set([
  'blog_posts',
  'depositRequests',
  'depositRecords',
  'transactionAudits',
  'investmentsList',
  'investmentActivities',
  'wonPrizesList',
  'userNotifications',
  'newsletterSubscribers',
  'updatedAt',
]);

export function syncStatePatchToMongo(patch: Record<string, any>): void {
  if (!dbInstance || !patch || typeof patch !== 'object') return;

  enqueueMongoWrite('syncStatePatch', async (db) => {
    const siteStateOps: Array<{
      updateOne: {
        filter: { key: string };
        update: { $set: { key: string; value: any; updatedAt: string } };
        upsert: true;
      };
    }> = [];
    const nowIso = new Date().toISOString();

    if (Array.isArray(patch.blog_posts)) {
      await replaceCollectionByKey(db, MONGO_COLLECTION_NAMES.blogPosts, patch.blog_posts, 'id');
    }
    if (Array.isArray(patch.depositRequests)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.depositRequests,
        patch.depositRequests,
        'id'
      );
    }
    if (patch.depositRecords && typeof patch.depositRecords === 'object') {
      await replaceDepositRecordsCollection(db, patch.depositRecords);
    }
    if (Array.isArray(patch.transactionAudits)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.transactionAudits,
        patch.transactionAudits,
        'id'
      );
    }
    if (Array.isArray(patch.investmentsList)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.investments,
        patch.investmentsList,
        'id'
      );
    }
    if (Array.isArray(patch.investmentActivities)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.investmentActivities,
        patch.investmentActivities,
        'id'
      );
    }
    if (Array.isArray(patch.wonPrizesList)) {
      await replaceCollectionByKey(db, MONGO_COLLECTION_NAMES.wonPrizes, patch.wonPrizesList, 'id');
    }
    if (Array.isArray(patch.userNotifications)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.userNotifications,
        patch.userNotifications,
        'id'
      );
    }
    if (Array.isArray(patch.newsletterSubscribers)) {
      await replaceCollectionByKey(
        db,
        MONGO_COLLECTION_NAMES.newsletterSubscribers,
        patch.newsletterSubscribers,
        'email'
      );
    }

    for (const [key, value] of Object.entries(patch)) {
      if (SPECIAL_STATE_COLLECTION_KEYS.has(key)) continue;
      if (!isSafeRecordKey(key) || value === undefined) continue;
      siteStateOps.push({
        updateOne: {
          filter: { key },
          update: {
            $set: {
              key,
              value: sanitizeForMongo(value),
              updatedAt: nowIso,
            },
          },
          upsert: true,
        },
      });
    }

    if (siteStateOps.length > 0) {
      await db.collection(MONGO_COLLECTION_NAMES.siteState).bulkWrite(siteStateOps);
    }
  });
}

export async function loadFullStateFromMongo(): Promise<Record<string, any> | null> {
  const db = await connectMongo();
  if (!db) return null;

  const [
    siteStateDocs,
    blogDocs,
    depositReqDocs,
    depositRecDocs,
    auditDocs,
    investmentDocs,
    activityDocs,
    wonPrizeDocs,
    notificationDocs,
    subscriberDocs,
  ] = await Promise.all([
    db.collection(MONGO_COLLECTION_NAMES.siteState).find({}).toArray(),
    db.collection(MONGO_COLLECTION_NAMES.blogPosts).find({}).sort({ publishedAt: -1 }).toArray(),
    db
      .collection(MONGO_COLLECTION_NAMES.depositRequests)
      .find({})
      .sort({ submittedAt: -1 })
      .toArray(),
    db.collection(MONGO_COLLECTION_NAMES.depositRecords).find({}).sort({ createdAt: -1 }).toArray(),
    db
      .collection(MONGO_COLLECTION_NAMES.transactionAudits)
      .find({})
      .sort({ createdAt: -1 })
      .toArray(),
    db.collection(MONGO_COLLECTION_NAMES.investments).find({}).toArray(),
    db
      .collection(MONGO_COLLECTION_NAMES.investmentActivities)
      .find({})
      .sort({ createdAt: -1 })
      .toArray(),
    db.collection(MONGO_COLLECTION_NAMES.wonPrizes).find({}).toArray(),
    db
      .collection(MONGO_COLLECTION_NAMES.userNotifications)
      .find({})
      .sort({ createdAt: -1 })
      .toArray(),
    db.collection(MONGO_COLLECTION_NAMES.newsletterSubscribers).find({}).toArray(),
  ]);

  const totalDocs =
    siteStateDocs.length +
    blogDocs.length +
    depositReqDocs.length +
    depositRecDocs.length +
    auditDocs.length +
    investmentDocs.length +
    activityDocs.length +
    wonPrizeDocs.length +
    notificationDocs.length +
    subscriberDocs.length;

  if (totalDocs === 0) {
    return null;
  }

  const out: Record<string, any> = {};
  for (const doc of siteStateDocs) {
    if (doc.key && isSafeRecordKey(String(doc.key))) {
      out[String(doc.key)] = doc.value;
    }
  }

  if (blogDocs.length > 0) out.blog_posts = blogDocs.map(stripMongoInternalFields);
  if (depositReqDocs.length > 0) out.depositRequests = depositReqDocs.map(stripMongoInternalFields);
  if (auditDocs.length > 0) out.transactionAudits = auditDocs.map(stripMongoInternalFields);
  if (investmentDocs.length > 0) out.investmentsList = investmentDocs.map(stripMongoInternalFields);
  if (activityDocs.length > 0) out.investmentActivities = activityDocs.map(stripMongoInternalFields);
  if (wonPrizeDocs.length > 0) out.wonPrizesList = wonPrizeDocs.map(stripMongoInternalFields);
  if (notificationDocs.length > 0)
    out.userNotifications = notificationDocs.map(stripMongoInternalFields);
  if (subscriberDocs.length > 0)
    out.newsletterSubscribers = subscriberDocs.map(stripMongoInternalFields);

  if (depositRecDocs.length > 0) {
    const grouped: Record<string, any[]> = {};
    for (const rawDoc of depositRecDocs) {
      const clean = stripMongoInternalFields(rawDoc);
      const uid = String(clean.userId || '');
      if (!uid) continue;
      if (!grouped[uid]) grouped[uid] = [];
      grouped[uid].push(clean);
    }
    out.depositRecords = grouped;
  }

  return out;
}

export async function syncFullSnapshotToMongoNow(snapshot: Record<string, any>): Promise<boolean> {
  const db = await connectMongo();
  if (!db) return false;
  syncStatePatchToMongo(snapshot);
  await writeQueue;
  return true;
}

export async function getMongoCollectionCounts(): Promise<Record<string, number>> {
  const db = dbInstance;
  if (!db) return {};
  const entries = await Promise.all(
    Object.values(MONGO_COLLECTION_NAMES).map(async (colName) => {
      try {
        const count = await db.collection(colName).countDocuments();
        return [colName, count] as const;
      } catch {
        return [colName, 0] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}

export async function getMongoStatus(): Promise<MongoStatusInfo> {
  const uri = getConfiguredUri();
  const dbName = getConfiguredDbName();
  const counts = dbInstance ? await getMongoCollectionCounts() : {};
  return {
    configured: Boolean(uri),
    connected: Boolean(dbInstance),
    dbName,
    hostPreview: maskMongoUri(uri),
    mode: dbInstance ? 'mongodb' : 'local_json_fallback',
    lastConnectedAt,
    lastError,
    collectionCounts: counts,
  };
}

export async function exportAllMongoCollections(): Promise<Record<string, any[]> | null> {
  const db = dbInstance;
  if (!db) return null;
  const result: Record<string, any[]> = {};
  for (const colName of Object.values(MONGO_COLLECTION_NAMES)) {
    const docs = await db.collection(colName).find({}).toArray();
    result[colName] = docs.map((d) => {
      const clean = stripMongoInternalFields(d);
      if (colName === MONGO_COLLECTION_NAMES.users) {
        const { passwordHash: _ph, passwordSalt: _ps, ...safeUser } = clean as Record<string, any>;
        return safeUser;
      }
      if (colName === MONGO_COLLECTION_NAMES.sessions) {
        const { token: _tok, ...safeSess } = clean as Record<string, any>;
        return {
          ...safeSess,
          tokenPreview: typeof _tok === 'string' ? `${_tok.slice(0, 8)}...` : '***',
        };
      }
      return clean;
    });
  }
  return result;
}
