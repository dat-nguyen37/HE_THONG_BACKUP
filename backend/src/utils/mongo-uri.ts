/**
 * MongoDB URI Utility
 * URI lưu trong DB / trả về API KHÔNG chứa mật khẩu; mật khẩu được mã hoá riêng
 * (passwordEncrypted) và chỉ ghép lại vào URI ngay trước khi kết nối.
 */

/** Bỏ mật khẩu khỏi URI (giữ username). URI không parse được → trả nguyên. */
export function stripUriPassword(uri: string | null | undefined): string | null {
  if (!uri) return uri ?? null;
  try {
    const url = new URL(uri);
    if (!url.password) return uri;
    url.password = "";
    return url.toString();
  } catch {
    return uri;
  }
}

/** Ghép mật khẩu (đã giải mã) vào URI để kết nối. */
export function withUriPassword(
  uri: string | null | undefined,
  password: string | null | undefined,
): string | undefined {
  if (!uri) return undefined;
  if (!password) return uri;
  try {
    const url = new URL(uri);
    if (!url.username) return uri;
    url.password = encodeURIComponent(password);
    return url.toString();
  } catch {
    return uri;
  }
}
