import JSZip from 'jszip';
import fs from 'fs';
import path from 'path';
import { generateSupabaseSchemaSql } from './supabase.ts';

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.git',
  'coverage',
  'private_digital_files',
  'apps-files',
]);

const EXCLUDED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  '.apex_auth_sessions.json',
  '.apex_cloudflare_secret.json',
  '.apex_admin_state.json',
]);

const SENSITIVE_KEY_RE =
  /(password|passwordHash|passwordSalt|secret|token|apiKey|smtpPass|privateKey|credential|hash|salt|otp|pin|signature)/i;

export function sanitizeSnapshotForExport(input: unknown, depth = 0): unknown {
  if (depth > 12 || input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeSnapshotForExport(item, depth + 1));
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (
        k === 'cloudflare_config' ||
        k === 'cloudflareConfig' ||
        k === 'smtpConfig' ||
        k === 'smtp_config' ||
        k === 'appSmtpProfiles' ||
        k === 'bulkSmtpProfiles'
      ) {
        continue;
      }
      if (SENSITIVE_KEY_RE.test(k) && typeof v === 'string' && v.length > 0) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeSnapshotForExport(v, depth + 1);
      }
    }
    return out;
  }
  return input;
}

function addDirectoryToZip(zip: JSZip, rootDir: string, currentDir: string, totalBytesRef: { bytes: number }) {
  const MAX_TOTAL_BYTES = 28 * 1024 * 1024;
  const MAX_FILE_BYTES = 2 * 1024 * 1024;
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const absPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      addDirectoryToZip(zip, rootDir, absPath, totalBytesRef);
      continue;
    }

    if (EXCLUDED_FILES.has(entry.name) || entry.name.startsWith('.env.') && entry.name !== '.env.example') {
      continue;
    }

    try {
      const stat = fs.statSync(absPath);
      if (stat.size > MAX_FILE_BYTES || totalBytesRef.bytes + stat.size > MAX_TOTAL_BYTES) {
        continue;
      }
      const content = fs.readFileSync(absPath);
      zip.file(relPath, content);
      totalBytesRef.bytes += stat.size;
    } catch {
      // skip unreadable file
    }
  }
}

export async function buildProjectExportZip(params: {
  rootDir: string;
  projectVersion: string;
  databaseSnapshot: Record<string, unknown>;
}): Promise<{ buffer: Buffer; filename: string; fileCount: number }> {
  const zip = new JSZip();
  const totalBytesRef = { bytes: 0 };

  addDirectoryToZip(zip, params.rootDir, params.rootDir, totalBytesRef);

  // Include generated Supabase SQL schema
  zip.file('supabase/schema.sql', generateSupabaseSchemaSql());

  // Include sanitized database backup JSON (secrets stripped)
  const sanitizedDb = sanitizeSnapshotForExport(params.databaseSnapshot);
  zip.file(
    'database-backup/aptfleet-supabase-export.json',
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        project: 'Aptfleet (aptfleet.store)',
        version: params.projectVersion,
        snapshot: sanitizedDb,
      },
      null,
      2
    )
  );

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const dateStr = new Date().toISOString().slice(0, 10);
  const safeVer = params.projectVersion.replace(/[^a-zA-Z0-9._-]/g, '');
  const filename = `aptfleet-v${safeVer || '2.4.0'}-bundle-${dateStr}.zip`;
  return {
    buffer,
    filename,
    fileCount: Object.keys(zip.files).length,
  };
}
