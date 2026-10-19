import crypto from 'crypto';
import { Readable, Transform } from 'stream';
import { finished } from 'stream/promises';

/**
 * Google Drive Connector — REST Drive v3 bằng fetch (không dùng thư viện googleapis).
 * Đường dẫn "/a/b/file.zip" tính từ thư mục gốc (rootFolderId → Shared Drive → My Drive),
 * được tra thành ID từng cấp và cache trong phiên kết nối.
 * Cùng interface với SFTP/FTP/S3: connect, listFiles, openReadStream, uploadFile, getSize,
 * exists, mkdir, rename, deleteFile, getDiskSpace.
 */

export type GDriveAuthType = 'service_account' | 'oauth';

export interface GDriveConfig {
  authType: GDriveAuthType;
  /** service_account: toàn bộ JSON key · oauth: refresh token */
  credentials: string;
  /** Shared Drive ID (null = My Drive) */
  driveId?: string | null;
  /** Thư mục gốc (null = gốc của drive) */
  rootFolderId?: string | null;
  /** OAuth client — mặc định lấy GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET */
  clientId?: string;
  clientSecret?: string;
  /** Ghi đè URL để test bằng server Drive giả */
  apiBase?: string;
  uploadBase?: string;
  tokenUrl?: string;
  /** Kích thước khối upload (bội số 256 KiB) */
  chunkSize?: number;
  /** Thời gian chờ giữa các lần thử lại (ms) — test đặt nhỏ */
  retryBaseMs?: number;
}

export interface GDriveFileInfo {
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
  isDirectory: boolean;
}

interface Entry {
  id: string;
  parentId: string | null;
  isFolder: boolean;
  size: number;
  modifiedTime?: string;
}

export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const DEFAULT_CHUNK = 8 * 1024 * 1024; // 8 MiB — Google yêu cầu bội số 256 KiB
const MAX_REQUEST_ATTEMPTS = 4;
const MAX_CHUNK_ATTEMPTS = 5;

/** Lỗi từ Drive. retryable=false → engine không thử lại (sai quyền, không tìm thấy…) */
export class GDriveError extends Error {
  constructor(message: string, public status: number, public reason?: string, public retryable = false) {
    super(message);
  }
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/** Giá trị chuỗi trong câu truy vấn Drive: escape \ và ' */
function q(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function splitPath(p: string): string[] {
  return (p || '/').replace(/\\/g, '/').split('/').filter((s) => s && s !== '.');
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Dịch lỗi Drive sang tiếng Việt; 429/5xx/rateLimit → retryable */
function toGDriveError(status: number, body: any, context: string): GDriveError {
  const err = body?.error || {};
  const reason: string | undefined = err.errors?.[0]?.reason || err.status || (typeof body?.error === 'string' ? body.error : undefined);
  const raw: string = err.message || body?.error_description || (typeof body?.error === 'string' ? body.error : '') || `HTTP ${status}`;

  if (reason === 'invalid_grant') {
    return new GDriveError('Google đã thu hồi hoặc từ chối quyền truy cập — bấm "Kết nối Google" lại (hoặc kiểm tra JSON service account).', status, reason);
  }
  if (reason === 'storageQuotaExceeded') {
    return new GDriveError('Drive đã hết dung lượng. Service account không có dung lượng riêng — phải ghi vào Shared Drive.', status, reason);
  }
  if (status === 429 || status >= 500 || reason === 'rateLimitExceeded' || reason === 'userRateLimitExceeded' || reason === 'backendError') {
    return new GDriveError(`Google Drive tạm thời quá tải (${raw}) — đang thử lại`, status, reason, true);
  }
  if (status === 401) return new GDriveError(`Xác thực Google thất bại: ${raw}`, status, reason);
  if (status === 403) return new GDriveError(`Không có quyền ${context}: ${raw}. Kiểm tra tài khoản đã được chia sẻ thư mục / là thành viên Shared Drive.`, status, reason);
  if (status === 404) return new GDriveError(`Không tìm thấy trên Drive (${context}) — ID sai hoặc chưa được chia sẻ cho tài khoản này`, status, reason);
  return new GDriveError(`Google Drive lỗi (${context}): ${raw}`, status, reason);
}

class GDriveConnector {
  private config: GDriveConfig;
  private apiBase: string;
  private uploadBase: string;
  private chunkSize: number;
  private retryBaseMs: number;
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;
  private rootId: string | null = null;
  private cache = new Map<string, Entry>();

  constructor(config: GDriveConfig) {
    this.config = config;
    this.apiBase = config.apiBase || 'https://www.googleapis.com/drive/v3';
    this.uploadBase = config.uploadBase || 'https://www.googleapis.com/upload/drive/v3';
    this.chunkSize = config.chunkSize || DEFAULT_CHUNK;
    this.retryBaseMs = config.retryBaseMs ?? 1000;
  }

  // ─── Xác thực ────────────────────────────────────────────────────────────

  private async fetchToken(): Promise<void> {
    let body: URLSearchParams;
    let tokenUrl = this.config.tokenUrl || GOOGLE_TOKEN_URL;

    if (this.config.authType === 'service_account') {
      let key: any;
      try {
        key = JSON.parse(this.config.credentials);
      } catch {
        throw new GDriveError('JSON service account không hợp lệ', 400);
      }
      if (!key.client_email || !key.private_key) throw new GDriveError('JSON service account thiếu client_email hoặc private_key', 400);
      if (!this.config.tokenUrl && key.token_uri) tokenUrl = key.token_uri;
      const now = Math.floor(Date.now() / 1000);
      const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
      const claims = base64url(JSON.stringify({ iss: key.client_email, scope: DRIVE_SCOPE, aud: tokenUrl, iat: now, exp: now + 3600 }));
      let signature: string;
      try {
        signature = base64url(crypto.sign('RSA-SHA256', Buffer.from(`${header}.${claims}`), key.private_key));
      } catch {
        throw new GDriveError('private_key trong JSON service account không đọc được', 400);
      }
      body = new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claims}.${signature}`,
      });
    } else {
      const clientId = this.config.clientId || process.env.GOOGLE_CLIENT_ID;
      const clientSecret = this.config.clientSecret || process.env.GOOGLE_CLIENT_SECRET;
      if (!clientId || !clientSecret) throw new GDriveError('Máy chủ InfraHub chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET', 400);
      body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.config.credentials,
        client_id: clientId,
        client_secret: clientSecret,
      });
    }

    let res: Response;
    try {
      res = await fetch(tokenUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    } catch (err: any) {
      throw new GDriveError(`Không kết nối được máy chủ xác thực Google: ${err.message}`, 0, undefined, true);
    }
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) throw toGDriveError(res.status, json, 'lấy token');
    this.accessToken = json.access_token;
    this.tokenExpiresAt = Date.now() + (Number(json.expires_in) || 3600) * 1000 - 60_000;
  }

  private async token(): Promise<string> {
    if (!this.accessToken || Date.now() >= this.tokenExpiresAt) await this.fetchToken();
    return this.accessToken!;
  }

  /**
   * Gọi API có xác thực. 401 → lấy token mới 1 lần; 429/5xx/lỗi mạng → thử lại có giãn cách.
   * expectStatus: các mã coi là thành công (mặc định 2xx).
   */
  private async request(
    method: string,
    url: string,
    init: { headers?: Record<string, string>; body?: any; context: string; okStatus?: number[] },
  ): Promise<Response> {
    let refreshed = false;
    for (let attempt = 1; ; attempt++) {
      const headers: Record<string, string> = { Authorization: `Bearer ${await this.token()}`, ...(init.headers || {}) };
      let res: Response;
      try {
        res = await fetch(url, { method, headers, body: init.body });
      } catch (err: any) {
        if (attempt >= MAX_REQUEST_ATTEMPTS) throw new GDriveError(`Mất kết nối tới Google Drive: ${err.message}`, 0, undefined, true);
        await sleep(this.retryBaseMs * 2 ** (attempt - 1));
        continue;
      }
      if (res.ok || init.okStatus?.includes(res.status)) return res;

      const json: any = await res.json().catch(() => ({}));
      if (res.status === 401 && !refreshed) {
        refreshed = true;
        this.accessToken = null;
        continue;
      }
      const err = toGDriveError(res.status, json, init.context);
      if (!err.retryable || attempt >= MAX_REQUEST_ATTEMPTS) throw err;
      await sleep(this.retryBaseMs * 2 ** (attempt - 1));
    }
  }

  private async json(method: string, path: string, params: Record<string, string>, context: string, body?: any): Promise<any> {
    const url = `${this.apiBase}${path}?${new URLSearchParams({ supportsAllDrives: 'true', ...params })}`;
    const res = await this.request(method, url, {
      context,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return res.status === 204 ? {} : res.json();
  }

  // ─── Kết nối ─────────────────────────────────────────────────────────────

  async connect(): Promise<void> {
    await this.token();
    const { driveId, rootFolderId } = this.config;
    if (driveId) {
      await this.json('GET', `/drives/${encodeURIComponent(driveId)}`, { fields: 'id,name' }, 'mở Shared Drive');
    }
    this.rootId = rootFolderId || driveId || 'root';
    if (rootFolderId) {
      const f = await this.json('GET', `/files/${encodeURIComponent(rootFolderId)}`, { fields: 'id,mimeType,trashed' }, 'mở thư mục gốc');
      if (f.mimeType !== FOLDER_MIME) throw new GDriveError('ID thư mục gốc không phải là thư mục', 400);
      if (f.trashed) throw new GDriveError('Thư mục gốc đang nằm trong thùng rác', 400);
    }
    this.cache.clear();
  }

  async disconnect(): Promise<void> {
    this.cache.clear();
  }

  private ensureConnected() {
    if (!this.rootId) throw new Error('Not connected');
  }

  // ─── Tra đường dẫn ───────────────────────────────────────────────────────

  private listParams(extra: Record<string, string>): Record<string, string> {
    const p: Record<string, string> = { includeItemsFromAllDrives: 'true', ...extra };
    if (this.config.driveId) {
      p.corpora = 'drive';
      p.driveId = this.config.driveId;
    }
    return p;
  }

  /** Con có tên `name` trong thư mục `parentId` (null nếu không có). Trùng tên → lấy cái tạo sớm nhất. */
  private async findChild(parentId: string, name: string): Promise<Entry | null> {
    const res = await this.json(
      'GET',
      '/files',
      this.listParams({
        q: `name = ${q(name)} and ${q(parentId)} in parents and trashed = false`,
        fields: 'files(id,mimeType,size,modifiedTime)',
        orderBy: 'createdTime',
        pageSize: '10',
      }),
      `tìm "${name}"`,
    );
    const f = res.files?.[0];
    if (!f) return null;
    return { id: f.id, parentId, isFolder: f.mimeType === FOLDER_MIME, size: Number(f.size) || 0, modifiedTime: f.modifiedTime };
  }

  /** Tra đường dẫn → mục trên Drive. createFolders: tạo các thư mục còn thiếu (mkdir -p). */
  private async resolve(path: string, createFolders = false): Promise<Entry | null> {
    this.ensureConnected();
    const parts = splitPath(path);
    let current: Entry = { id: this.rootId!, parentId: null, isFolder: true, size: 0 };
    let key = '';
    for (let i = 0; i < parts.length; i++) {
      key += '/' + parts[i];
      let next = this.cache.get(key) || null;
      if (!next) {
        next = await this.findChild(current.id, parts[i]);
        if (!next && createFolders) {
          const created = await this.json('POST', '/files', { fields: 'id' }, `tạo thư mục "${parts[i]}"`, {
            name: parts[i],
            mimeType: FOLDER_MIME,
            parents: [current.id],
          });
          next = { id: created.id, parentId: current.id, isFolder: true, size: 0 };
        }
        if (!next) return null;
        this.cache.set(key, next);
      }
      if (i < parts.length - 1 && !next.isFolder) return null; // đi xuyên qua một file
      current = next;
    }
    return current;
  }

  private parentAndName(path: string): { parent: string; name: string } {
    const parts = splitPath(path);
    if (parts.length === 0) throw new GDriveError('Đường dẫn file trống', 400);
    return { parent: '/' + parts.slice(0, -1).join('/'), name: parts[parts.length - 1] };
  }

  private cacheKey(path: string) {
    return '/' + splitPath(path).join('/');
  }

  // ─── Thao tác file ───────────────────────────────────────────────────────

  async listFiles(remotePath: string): Promise<GDriveFileInfo[]> {
    const folder = await this.resolve(remotePath);
    if (!folder || !folder.isFolder) throw new GDriveError(`Không tìm thấy thư mục ${remotePath} (no such file)`, 404);

    const base = this.cacheKey(remotePath);
    const out: GDriveFileInfo[] = [];
    let pageToken: string | undefined;
    do {
      const res = await this.json(
        'GET',
        '/files',
        this.listParams({
          q: `${q(folder.id)} in parents and trashed = false`,
          fields: 'nextPageToken,files(id,name,mimeType,size,modifiedTime)',
          pageSize: '1000',
          ...(pageToken ? { pageToken } : {}),
        }),
        `liệt kê ${remotePath}`,
      );
      for (const f of res.files || []) {
        const isFolder = f.mimeType === FOLDER_MIME;
        // Google Docs/Sheets/Slides không có file gốc để tải bằng alt=media → bỏ qua
        if (!isFolder && String(f.mimeType).startsWith('application/vnd.google-apps.')) continue;
        const childPath = base === '/' ? `/${f.name}` : `${base}/${f.name}`;
        // Trùng tên trong cùng thư mục: giữ mục đầu tiên (khớp findChild)
        if (!this.cache.has(childPath)) {
          this.cache.set(childPath, { id: f.id, parentId: folder.id, isFolder, size: Number(f.size) || 0, modifiedTime: f.modifiedTime });
        }
        out.push({
          name: f.name,
          path: childPath,
          size: isFolder ? 0 : Number(f.size) || 0,
          modifiedAt: f.modifiedTime ? new Date(f.modifiedTime) : new Date(),
          isDirectory: isFolder,
        });
      }
      pageToken = res.nextPageToken;
    } while (pageToken);
    return out;
  }

  /** Stream đọc file từ byte startAt (header Range) */
  async openReadStream(remotePath: string, startAt = 0): Promise<{ stream: Readable; done: Promise<void> }> {
    const entry = await this.resolve(remotePath);
    if (!entry || entry.isFolder) throw new GDriveError(`Không tìm thấy file ${remotePath} (no such file)`, 404);
    const url = `${this.apiBase}/files/${encodeURIComponent(entry.id)}?alt=media&supportsAllDrives=true`;
    const res = await this.request('GET', url, {
      context: `tải ${remotePath}`,
      headers: startAt > 0 ? { Range: `bytes=${startAt}-` } : undefined,
    });
    if (!res.body) throw new GDriveError('Google Drive trả về nội dung rỗng', res.status, undefined, true);

    let stream: Readable = Readable.fromWeb(res.body as any);
    if (startAt > 0 && res.status === 200) {
      // Máy chủ bỏ qua Range → tự bỏ startAt byte đầu
      let skip = startAt;
      stream = stream.pipe(
        new Transform({
          transform(chunk: Buffer, _enc, cb) {
            if (skip >= chunk.length) {
              skip -= chunk.length;
              return cb();
            }
            const rest = chunk.subarray(skip);
            skip = 0;
            cb(null, rest);
          },
        }),
      );
    }
    return { stream, done: finished(stream) };
  }

  /** Tải về cả file vào RAM — chỉ dùng cho file nhỏ (vd. .part.json) */
  async downloadToBuffer(remotePath: string): Promise<Buffer> {
    const { stream } = await this.openReadStream(remotePath);
    const chunks: Buffer[] = [];
    for await (const c of stream) chunks.push(Buffer.from(c));
    return Buffer.concat(chunks);
  }

  /**
   * Upload resumable theo khối. Trong một lần gọi: khối lỗi → hỏi Google đã nhận tới byte nào
   * và gửi tiếp phần còn lại (không gửi lại từ đầu). File cùng tên đã có → cập nhật nội dung (giữ ID).
   */
  async uploadFile(remotePath: string, data: Buffer | Readable, knownSize?: number, appendAt = 0): Promise<void> {
    if (appendAt > 0) throw new GDriveError('Google Drive không hỗ trợ ghi nối tiếp', 400);
    const { parent, name } = this.parentAndName(remotePath);
    const parentEntry = await this.resolve(parent, true);
    if (!parentEntry || !parentEntry.isFolder) throw new GDriveError(`Không tạo được thư mục ${parent}`, 400);
    const existing = await this.findChild(parentEntry.id, name);
    if (existing?.isFolder) throw new GDriveError(`Đã có thư mục cùng tên ${remotePath}`, 409);

    const total = knownSize !== undefined && knownSize >= 0 ? knownSize : undefined;
    const initHeaders: Record<string, string> = {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'application/octet-stream',
    };
    if (total !== undefined) initHeaders['X-Upload-Content-Length'] = String(total);
    const initUrl = existing
      ? `${this.uploadBase}/files/${encodeURIComponent(existing.id)}?uploadType=resumable&supportsAllDrives=true`
      : `${this.uploadBase}/files?uploadType=resumable&supportsAllDrives=true`;
    const initRes = await this.request(existing ? 'PATCH' : 'POST', initUrl, {
      context: `bắt đầu tải lên ${remotePath}`,
      headers: initHeaders,
      body: JSON.stringify(existing ? {} : { name, parents: [parentEntry.id] }),
    });
    const session = initRes.headers.get('location');
    if (!session) throw new GDriveError('Google Drive không trả về phiên tải lên', initRes.status, undefined, true);

    const stream = Buffer.isBuffer(data) ? Readable.from([data]) : data;
    let pending: Buffer[] = [];
    let pendingLen = 0;
    let offset = 0;
    let result: any = null;

    const take = (n: number): Buffer => {
      const all = pending.length === 1 ? pending[0] : Buffer.concat(pending);
      const head = all.subarray(0, n);
      const rest = all.subarray(n);
      pending = rest.length ? [rest] : [];
      pendingLen = rest.length;
      return head;
    };

    for await (const chunk of stream) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      pending.push(buf);
      pendingLen += buf.length;
      while (pendingLen >= this.chunkSize) {
        const part = take(this.chunkSize);
        // Khối đúng bằng phần cuối của file đã biết kích thước → gửi như khối cuối
        const isLast = total !== undefined && offset + part.length === total && pendingLen === 0;
        result = await this.sendChunk(session, part, offset, isLast ? offset + part.length : total, remotePath);
        offset += part.length;
      }
    }
    // Khối cuối: phần còn lại (có thể rỗng khi file 0 byte hoặc dài đúng bội số khối và chưa biết tổng)
    if (result === null || result === 'incomplete') {
      const last = take(pendingLen);
      result = await this.sendChunk(session, last, offset, offset + last.length, remotePath);
      offset += last.length;
    }
    if (!result || result === 'incomplete') throw new GDriveError('Tải lên chưa hoàn tất', 0, undefined, true);

    const id = result.id || existing?.id;
    const key = this.cacheKey(remotePath);
    if (id) {
      this.cache.set(key, { id, parentId: parentEntry.id, isFolder: false, size: offset, modifiedTime: result.modifiedTime });
    } else {
      this.cache.delete(key); // không biết ID (xác nhận qua truy vấn trạng thái) → tra lại khi cần
    }
  }

  /**
   * Gửi một khối. total = undefined khi chưa biết tổng (khối giữa). Trả về JSON file khi xong,
   * 'incomplete' khi Google chờ khối tiếp theo.
   */
  private async sendChunk(session: string, part: Buffer, start: number, total: number | undefined, remotePath: string): Promise<any> {
    let sent = 0; // số byte của khối này Google đã xác nhận
    for (let attempt = 1; ; attempt++) {
      const body = part.subarray(sent);
      const from = start + sent;
      const totalStr = total === undefined ? '*' : String(total);
      const range = body.length > 0 ? `bytes ${from}-${from + body.length - 1}/${totalStr}` : `bytes */${totalStr}`;
      try {
        const res = await fetch(session, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${await this.token()}`, 'Content-Length': String(body.length), 'Content-Range': range },
          body: body.length > 0 ? body : undefined,
        });
        if (res.status === 200 || res.status === 201) return res.json().catch(() => ({}));
        if (res.status === 308) {
          const received = this.receivedFromRange(res.headers.get('range'));
          if (received >= start + part.length) return 'incomplete';
          sent = Math.max(0, received - start); // Google nhận thiếu → gửi tiếp phần còn lại
          continue;
        }
        const json: any = await res.json().catch(() => ({}));
        if (res.status === 404 || res.status === 410) throw new GDriveError('Phiên tải lên Google Drive đã hết hạn — sẽ tải lại file từ đầu', res.status, undefined, true);
        const err = toGDriveError(res.status, json, `tải lên ${remotePath}`);
        if (!err.retryable) throw err;
        if (attempt >= MAX_CHUNK_ATTEMPTS) throw err;
      } catch (err: any) {
        if (err instanceof GDriveError && (!err.retryable || attempt >= MAX_CHUNK_ATTEMPTS || err.status === 404 || err.status === 410)) throw err;
        if (attempt >= MAX_CHUNK_ATTEMPTS) throw new GDriveError(`Mất kết nối khi tải lên Google Drive: ${err.message}`, 0, undefined, true);
      }
      await sleep(this.retryBaseMs * 2 ** (attempt - 1));
      // Hỏi Google đã nhận tới đâu rồi gửi tiếp
      const status = await this.queryUploadStatus(session, total);
      if (status === 'done') return {};
      if (status !== null) sent = Math.min(part.length, Math.max(0, status - start));
    }
  }

  /** Số byte Google đã nhận của phiên (null nếu không hỏi được, 'done' nếu đã xong) */
  private async queryUploadStatus(session: string, total: number | undefined): Promise<number | 'done' | null> {
    try {
      const res = await fetch(session, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${await this.token()}`, 'Content-Length': '0', 'Content-Range': `bytes */${total ?? '*'}` },
      });
      if (res.status === 200 || res.status === 201) return 'done';
      if (res.status === 308) return this.receivedFromRange(res.headers.get('range'));
      return null;
    } catch {
      return null;
    }
  }

  /** "bytes=0-1048575" → 1048576; không có header → 0 */
  private receivedFromRange(header: string | null): number {
    const m = header?.match(/bytes=0-(\d+)/);
    return m ? Number(m[1]) + 1 : 0;
  }

  async getSize(remotePath: string): Promise<number | null> {
    const entry = await this.resolve(remotePath).catch(() => null);
    return entry && !entry.isFolder ? entry.size : null;
  }

  async exists(remotePath: string): Promise<boolean> {
    return (await this.resolve(remotePath).catch(() => null)) !== null;
  }

  async mkdir(remotePath: string): Promise<void> {
    await this.resolve(remotePath, true);
  }

  async rename(fromPath: string, toPath: string): Promise<void> {
    const entry = await this.resolve(fromPath);
    if (!entry) throw new GDriveError(`Không tìm thấy ${fromPath} (no such file)`, 404);
    const { parent, name } = this.parentAndName(toPath);
    const newParent = await this.resolve(parent, true);
    if (!newParent) throw new GDriveError(`Không tạo được thư mục ${parent}`, 400);
    const params: Record<string, string> = { fields: 'id' };
    if (entry.parentId && entry.parentId !== newParent.id) {
      params.addParents = newParent.id;
      params.removeParents = entry.parentId;
    }
    await this.json('PATCH', `/files/${encodeURIComponent(entry.id)}`, params, `đổi tên ${fromPath}`, { name });
    this.cache.delete(this.cacheKey(fromPath));
    this.cache.set(this.cacheKey(toPath), { ...entry, parentId: newParent.id });
  }

  /** Chuyển vào thùng rác (khôi phục được trong 30 ngày) thay vì xoá vĩnh viễn */
  async deleteFile(remotePath: string): Promise<void> {
    const entry = await this.resolve(remotePath);
    if (!entry) return;
    await this.json('PATCH', `/files/${encodeURIComponent(entry.id)}`, { fields: 'id' }, `xoá ${remotePath}`, { trashed: true });
    this.cache.delete(this.cacheKey(remotePath));
  }

  async getDiskSpace(): Promise<{ total: number; available: number; used: number }> {
    if (this.config.driveId) return { total: Infinity, available: Infinity, used: 0 };
    const about = await this.json('GET', '/about', { fields: 'storageQuota' }, 'đọc dung lượng');
    const limit = Number(about.storageQuota?.limit);
    const used = Number(about.storageQuota?.usage) || 0;
    if (!limit) return { total: Infinity, available: Infinity, used };
    return { total: limit, available: Math.max(0, limit - used), used };
  }
}

export default GDriveConnector;
