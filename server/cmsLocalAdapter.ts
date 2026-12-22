import fs from 'fs';
import {DatabaseSync} from 'node:sqlite';
import path from 'path';
import type {
  CmsD1Database,
  CmsD1PreparedStatement,
  CmsD1Result,
  CmsEnv,
  CmsR2Bucket,
  CmsR2ObjectBody,
} from '../worker/types.ts';

function normalizeBindParam(v: unknown): string | number | bigint | Uint8Array | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
  if (v instanceof Uint8Array) return v;
  return String(v);
}

export class LocalSqliteD1Adapter implements CmsD1Database {
  private db: DatabaseSync;

  constructor(dbPath: string, migrationSqlPath: string) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS _local_migrations (
        name TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `);

    const applySqlFile = (name: string, sql: string) => {
      const already = this.db
        .prepare('SELECT name FROM _local_migrations WHERE name = ?')
        .get(name) as {name?: string} | undefined;
      if (already?.name) return;

      // Legacy DB upgrade safety: if upgrading an existing local DB that predates _local_migrations,
      // skip ALTER TABLE ADD COLUMN if the column is already present.
      let effectiveSql = sql;
      if (name === '0003_portfolio_cms.sql') {
        const cols = this.db.prepare('PRAGMA table_info(posts)').all() as Array<{name?: string}>;
        if (cols.some((c) => c.name === 'is_featured')) {
          effectiveSql = effectiveSql.replace(
            /ALTER\s+TABLE\s+posts\s+ADD\s+COLUMN\s+is_featured[^;]*;/i,
            '',
          );
        }
      }
      if (name === '0004_embedded_media.sql') {
        const postCols = this.db.prepare('PRAGMA table_info(posts)').all() as Array<{name?: string}>;
        if (postCols.some((c) => c.name === 'embedded_media_json')) {
          effectiveSql = effectiveSql.replace(
            /ALTER\s+TABLE\s+posts\s+ADD\s+COLUMN\s+embedded_media_json[^;]*;/i,
            '',
          );
        }
        const projCols = this.db
          .prepare('PRAGMA table_info(portfolio_projects)')
          .all() as Array<{name?: string}>;
        if (projCols.some((c) => c.name === 'embedded_media_json')) {
          effectiveSql = effectiveSql.replace(
            /ALTER\s+TABLE\s+portfolio_projects\s+ADD\s+COLUMN\s+embedded_media_json[^;]*;/i,
            '',
          );
        }
      }
      if (name === '0005_event_dates.sql') {
        const postCols = this.db.prepare('PRAGMA table_info(posts)').all() as Array<{name?: string}>;
        if (postCols.some((c) => c.name === 'event_start_date')) {
          effectiveSql = effectiveSql.replace(
            /ALTER\s+TABLE\s+posts\s+ADD\s+COLUMN\s+event_start_date[^;]*;/i,
            '',
          );
        }
        if (postCols.some((c) => c.name === 'event_end_date')) {
          effectiveSql = effectiveSql.replace(
            /ALTER\s+TABLE\s+posts\s+ADD\s+COLUMN\s+event_end_date[^;]*;/i,
            '',
          );
        }
      }

      if (effectiveSql.trim()) {
        this.db.exec(effectiveSql);
      }
      this.db
        .prepare('INSERT OR IGNORE INTO _local_migrations (name, applied_at) VALUES (?, ?)')
        .run(name, new Date().toISOString());
    };

    if (fs.existsSync(migrationSqlPath)) {
      const stat = fs.statSync(migrationSqlPath);
      if (stat.isDirectory()) {
        const files = fs
          .readdirSync(migrationSqlPath)
          .filter((f) => f.endsWith('.sql'))
          .sort();
        for (const file of files) {
          const sql = fs.readFileSync(path.join(migrationSqlPath, file), 'utf-8');
          applySqlFile(file, sql);
        }
      } else {
        const migrationSql = fs.readFileSync(migrationSqlPath, 'utf-8');
        applySqlFile(path.basename(migrationSqlPath), migrationSql);
      }
    }
  }

  private isReadQuery(query: string): boolean {
    const cleaned = query.replace(/^\s*(?:--[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*/, '').trim();
    return /^(SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(cleaned);
  }

  private statementRunners = new WeakMap<
    CmsD1PreparedStatement,
    {execute: () => CmsD1Result<unknown>}
  >();

  prepare(query: string): CmsD1PreparedStatement {
    const stmt = this.db.prepare(query);
    const isRead = this.isReadQuery(query);
    let boundArgs: Array<string | number | bigint | Uint8Array | null> = [];

    const wrapper: CmsD1PreparedStatement = {
      bind(...values: unknown[]) {
        boundArgs = values.map(normalizeBindParam);
        return wrapper;
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const row = stmt.get(...boundArgs) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (colName) {
          return (row[colName] as T) ?? null;
        }
        return row as T;
      },
      async all<T = Record<string, unknown>>(): Promise<CmsD1Result<T>> {
        if (!isRead) {
          const info = stmt.run(...boundArgs);
          return {results: [], success: true, meta: {changes: info.changes}};
        }
        const rows = stmt.all(...boundArgs) as T[];
        return {results: rows, success: true};
      },
      async run(): Promise<CmsD1Result> {
        const info = stmt.run(...boundArgs);
        return {results: [], success: true, meta: {changes: info.changes}};
      },
    };
    this.statementRunners.set(wrapper, {
      execute: () => {
        if (isRead) {
          const rows = stmt.all(...boundArgs);
          return {results: rows, success: true};
        }
        const info = stmt.run(...boundArgs);
        return {results: [], success: true, meta: {changes: info.changes}};
      },
    });
    return wrapper;
  }

  async batch<T = Record<string, unknown>>(
    statements: CmsD1PreparedStatement[],
  ): Promise<CmsD1Result<T>[]> {
    if (statements.length === 0) return [];
    const results: CmsD1Result<T>[] = [];
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      for (const s of statements) {
        const runner = this.statementRunners.get(s);
        if (runner) {
          results.push(runner.execute() as CmsD1Result<T>);
        } else {
          results.push(await s.all<T>());
        }
      }
      this.db.exec('COMMIT;');
      return results;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // Ignore rollback errors if SQLite already rolled back
      }
      throw err;
    }
  }

  async exec(query: string): Promise<unknown> {
    this.db.exec(query);
    return {success: true};
  }

  close(): void {
    this.db.close();
  }
}

interface StoredR2Meta {
  contentType?: string;
  cacheControl?: string;
  customMetadata?: Record<string, string>;
}

export class LocalDiskR2Adapter implements CmsR2Bucket {
  private rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
    if (!fs.existsSync(this.rootDir)) {
      fs.mkdirSync(this.rootDir, {recursive: true});
    }
  }

  private resolveSafePath(key: string): string | null {
    const clean = key.replace(/^\/+/, '');
    const target = path.resolve(this.rootDir, clean);
    if (!target.startsWith(this.rootDir + path.sep) && target !== this.rootDir) {
      return null;
    }
    return target;
  }

  async get(key: string): Promise<CmsR2ObjectBody | null> {
    const filePath = this.resolveSafePath(key);
    if (!filePath || !fs.existsSync(filePath)) return null;
    const metaPath = `${filePath}.meta.json`;
    let meta: StoredR2Meta = {};
    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as StoredR2Meta;
      } catch {
        meta = {};
      }
    }
    const buf = fs.readFileSync(filePath);
    const uint8 = new Uint8Array(buf);
    return {
      key,
      size: uint8.byteLength,
      httpMetadata: {
        contentType: meta.contentType,
        cacheControl: meta.cacheControl,
      },
      body: uint8,
      async arrayBuffer() {
        return uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength);
      },
    };
  }

  async put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: {
      httpMetadata?: {contentType?: string; cacheControl?: string};
      customMetadata?: Record<string, string>;
    },
  ): Promise<unknown> {
    const filePath = this.resolveSafePath(key);
    if (!filePath) throw new Error('Invalid R2 storage key.');
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }

    const bytes =
      typeof value === 'string'
        ? Buffer.from(value, 'utf-8')
        : value instanceof Uint8Array
          ? Buffer.from(value)
          : Buffer.from(new Uint8Array(value));

    fs.writeFileSync(filePath, bytes);
    const meta: StoredR2Meta = {
      contentType: options?.httpMetadata?.contentType,
      cacheControl: options?.httpMetadata?.cacheControl,
      customMetadata: options?.customMetadata,
    };
    fs.writeFileSync(`${filePath}.meta.json`, JSON.stringify(meta, null, 2), 'utf-8');
    return {key, size: bytes.byteLength};
  }

  async delete(key: string | string[]): Promise<void> {
    const keys = Array.isArray(key) ? key : [key];
    for (const k of keys) {
      const filePath = this.resolveSafePath(k);
      if (!filePath) continue;
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      if (fs.existsSync(`${filePath}.meta.json`)) fs.unlinkSync(`${filePath}.meta.json`);
    }
  }
}

export function createLocalCmsEnv(baseDir: string): CmsEnv {
  const dbPath = path.join(baseDir, 'data', 'cms.db');
  const migrationPath = path.join(baseDir, 'migrations');
  const r2Dir = path.join(baseDir, 'data', 'r2-media');

  return {
    DB: new LocalSqliteD1Adapter(dbPath, migrationPath),
    MEDIA_BUCKET: new LocalDiskR2Adapter(r2Dir),
    SITE_URL: process.env.SITE_URL || process.env.APP_URL || 'http://localhost:3000',
    ADMIN_URL: process.env.ADMIN_URL || 'http://localhost:3000/admin',
    MAX_UPLOAD_BYTES: process.env.MAX_UPLOAD_BYTES || '10485760',
    CF_ACCESS_TEAM_DOMAIN: process.env.CF_ACCESS_TEAM_DOMAIN || '',
    CF_ACCESS_AUD: process.env.CF_ACCESS_AUD || '',
    ADMIN_ALLOWED_EMAILS: process.env.ADMIN_ALLOWED_EMAILS || 'whpdotorg@gmail.com',
    ADMIN_PASSCODE: process.env.ADMIN_PASSCODE || '',
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET || '',
  };
}
