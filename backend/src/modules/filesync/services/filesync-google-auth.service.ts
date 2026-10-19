import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import encryptionService from '../../connection/services/encryption.service';
import { AppError, ValidationError } from '../../auth/types/auth.types';
import { DRIVE_SCOPE, GOOGLE_TOKEN_URL } from '../connectors/gdrive.connector';

/**
 * Đăng nhập Google (OAuth) cho kho Google Drive.
 * 1. getAuthUrl → URL Google, state = JWT purpose "google_oauth" (10 phút) chứa userId + nonce.
 * 2. Google gọi /callback?code&state → đổi code lấy refresh token → cất tạm (đã mã hoá) theo nonce.
 * 3. Form hỏi getStatus(nonce) tới khi có connectToken → gửi kèm khi test / lưu kho.
 * Không dựa vào window.opener (Google đặt COOP làm mất liên kết popup) — form tự hỏi trạng thái.
 * Kho tạm nằm trong RAM: khởi động lại backend trong lúc đăng nhập thì bấm "Kết nối Google" lại.
 */

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const STATE_TTL = '10m';
const PENDING_TTL_MS = 15 * 60 * 1000;

type Pending =
  | { userId: string; status: 'pending'; expiresAt: number }
  | { userId: string; status: 'error'; message: string; expiresAt: number }
  | { userId: string; status: 'done'; email: string; connectToken: string; expiresAt: number };

interface StoredToken {
  userId: string;
  email: string;
  encrypted: string;
  iv: string;
  tag: string;
  expiresAt: number;
}

/** nonce → trạng thái đăng nhập */
const pendingByNonce = new Map<string, Pending>();
/** connectToken → refresh token đã mã hoá */
const tokensByConnect = new Map<string, StoredToken>();

function sweep() {
  const now = Date.now();
  for (const [k, v] of pendingByNonce) if (v.expiresAt < now) pendingByNonce.delete(k);
  for (const [k, v] of tokensByConnect) if (v.expiresAt < now) tokensByConnect.delete(k);
}

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new AppError('Thiếu JWT_SECRET', 500, 'INTERNAL_ERROR');
  return s;
}

function clientConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return { clientId, clientSecret, redirectUri: redirectUri() };
}

/** GOOGLE_REDIRECT_URI hoặc <APP_URL>/api/filesync/google/callback (production: nginx cùng origin) */
export function redirectUri(): string | null {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  if (process.env.APP_URL) return `${process.env.APP_URL.replace(/\/+$/, '')}/api/filesync/google/callback`;
  return null;
}

const googleAuthService = {
  isConfigured(): boolean {
    const c = clientConfig();
    return !!(c.clientId && c.clientSecret && c.redirectUri);
  },

  getConfig() {
    return { oauthConfigured: this.isConfigured(), redirectUri: redirectUri() };
  },

  getAuthUrl(userId: string): { url: string; nonce: string } {
    sweep();
    const { clientId, redirectUri: redirect } = clientConfig();
    if (!this.isConfigured()) {
      throw new ValidationError('Máy chủ InfraHub chưa cấu hình đăng nhập Google (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI). Dùng service account hoặc nhờ quản trị cấu hình.');
    }
    const nonce = crypto.randomBytes(16).toString('hex');
    const state = jwt.sign({ purpose: 'google_oauth', sub: userId, nonce }, secret(), { expiresIn: STATE_TTL });
    pendingByNonce.set(nonce, { userId, status: 'pending', expiresAt: Date.now() + PENDING_TTL_MS });

    const params = new URLSearchParams({
      client_id: clientId!,
      redirect_uri: redirect!,
      response_type: 'code',
      scope: `${DRIVE_SCOPE} openid email`,
      access_type: 'offline',
      prompt: 'consent', // luôn trả refresh_token
      include_granted_scopes: 'true',
      state,
    });
    return { url: `${AUTH_ENDPOINT}?${params}`, nonce };
  },

  /** Google chuyển hướng về đây. Trả thông điệp để hiện trong popup. */
  async handleCallback(query: { code?: string; state?: string; error?: string }): Promise<{ ok: boolean; message: string }> {
    sweep();
    let payload: any;
    try {
      payload = jwt.verify(String(query.state || ''), secret());
    } catch {
      return { ok: false, message: 'Liên kết đăng nhập đã hết hạn hoặc không hợp lệ. Đóng cửa sổ và bấm "Kết nối Google" lại.' };
    }
    if (payload?.purpose !== 'google_oauth' || !payload.nonce || !payload.sub) {
      return { ok: false, message: 'Liên kết đăng nhập không hợp lệ.' };
    }
    const { nonce, sub: userId } = payload as { nonce: string; sub: string };
    const fail = (message: string) => {
      pendingByNonce.set(nonce, { userId, status: 'error', message, expiresAt: Date.now() + PENDING_TTL_MS });
      return { ok: false, message };
    };

    if (query.error) return fail(query.error === 'access_denied' ? 'Bạn đã từ chối cấp quyền Google Drive.' : `Google báo lỗi: ${query.error}`);
    if (!query.code) return fail('Google không trả về mã xác nhận.');

    const { clientId, clientSecret, redirectUri: redirect } = clientConfig();
    let json: any;
    try {
      const res = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: query.code,
          client_id: clientId!,
          client_secret: clientSecret!,
          redirect_uri: redirect!,
        }),
      });
      json = await res.json().catch(() => ({}));
      if (!res.ok) return fail(`Không đổi được mã xác nhận: ${json.error_description || json.error || res.status}`);
    } catch (err: any) {
      return fail(`Không kết nối được Google: ${err.message}`);
    }
    if (!json.refresh_token) return fail('Google không trả về refresh token. Vào myaccount.google.com/permissions gỡ quyền InfraHub rồi kết nối lại.');
    if (!String(json.scope || '').includes(DRIVE_SCOPE)) return fail('Chưa cấp quyền Google Drive — khi đăng nhập hãy tích chọn quyền truy cập Drive.');

    // Email lấy từ id_token (nhận trực tiếp từ Google qua HTTPS nên không cần kiểm chữ ký lại)
    let email = '';
    try {
      email = JSON.parse(Buffer.from(String(json.id_token).split('.')[1], 'base64url').toString('utf8')).email || '';
    } catch {
      // bỏ qua — email chỉ để hiển thị
    }

    const { encrypted, iv, tag } = encryptionService.encrypt(json.refresh_token);
    const connectToken = crypto.randomBytes(24).toString('hex');
    tokensByConnect.set(connectToken, { userId, email, encrypted, iv, tag, expiresAt: Date.now() + PENDING_TTL_MS });
    pendingByNonce.set(nonce, { userId, status: 'done', email, connectToken, expiresAt: Date.now() + PENDING_TTL_MS });
    return { ok: true, message: email ? `Đã kết nối ${email}. Bạn có thể đóng cửa sổ này.` : 'Đã kết nối Google Drive. Bạn có thể đóng cửa sổ này.' };
  },

  getStatus(nonce: string, userId: string): { status: 'pending' | 'done' | 'error'; email?: string; connectToken?: string; message?: string } {
    sweep();
    const p = pendingByNonce.get(nonce);
    if (!p || p.userId !== userId) return { status: 'error', message: 'Phiên kết nối Google đã hết hạn. Bấm "Kết nối Google" lại.' };
    if (p.status === 'done') return { status: 'done', email: p.email, connectToken: p.connectToken };
    if (p.status === 'error') return { status: 'error', message: p.message };
    return { status: 'pending' };
  },

  /** Refresh token của một lần kết nối (chỉ đúng user đã đăng nhập). consume=true → dùng một lần. */
  takeRefreshToken(connectToken: string, userId: string, consume: boolean): { refreshToken: string; email: string } {
    sweep();
    const t = tokensByConnect.get(connectToken);
    if (!t || t.userId !== userId) throw new ValidationError('Phiên kết nối Google đã hết hạn. Bấm "Kết nối Google" lại.');
    if (consume) tokensByConnect.delete(connectToken);
    return { refreshToken: encryptionService.decrypt(t.encrypted, t.iv, t.tag), email: t.email };
  },
};

export default googleAuthService;
