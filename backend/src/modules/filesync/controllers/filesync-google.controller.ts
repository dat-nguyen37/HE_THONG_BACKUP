import crypto from 'crypto';
import { Request, Response } from 'express';
import googleAuthService from '../services/filesync-google-auth.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export class FileSyncGoogleController {
  /** GET /api/filesync/google/config — form biết có bật được "Kết nối Google" không */
  getConfig = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ success: true, data: googleAuthService.getConfig() } as ApiResponse);
  };

  /** POST /api/filesync/google/auth-url */
  getAuthUrl = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = googleAuthService.getAuthUrl(req.user!.userId);
      res.status(200).json({ success: true, data } as ApiResponse);
    } catch (error) {
      this.handleError(res, error);
    }
  };

  /** GET /api/filesync/google/status/:nonce — form hỏi định kỳ tới khi đăng nhập xong */
  getStatus = async (req: Request, res: Response): Promise<void> => {
    const data = googleAuthService.getStatus(String(req.params.nonce), req.user!.userId);
    res.status(200).json({ success: true, data } as ApiResponse);
  };

  /** GET /api/filesync/google/callback — Google chuyển hướng về (popup), không có header auth */
  callback = async (req: Request, res: Response): Promise<void> => {
    let result: { ok: boolean; message: string };
    try {
      result = await googleAuthService.handleCallback(req.query as any);
    } catch (error: any) {
      console.error('❌ Google OAuth callback:', error?.message);
      result = { ok: false, message: 'Có lỗi khi kết nối Google. Đóng cửa sổ và thử lại.' };
    }
    const nonce = crypto.randomBytes(12).toString('base64');
    // Trang nhỏ tự đóng; ghi đè CSP mặc định của helmet để cho phép script có nonce
    res.setHeader('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.ok ? 200 : 400).type('html').send(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>InfraHub — Google Drive</title>
<style>body{font-family:system-ui,sans-serif;display:flex;min-height:90vh;align-items:center;justify-content:center;background:#f4f6fa;color:#101828}
div{background:#fff;border:1px solid #e4e8ef;border-radius:12px;padding:28px 32px;max-width:420px;text-align:center}
b{display:block;font-size:18px;margin-bottom:8px;color:${result.ok ? '#16a34a' : '#dc2626'}}</style></head>
<body><div><b>${result.ok ? 'Đã kết nối Google Drive' : 'Chưa kết nối được'}</b>${escapeHtml(result.message)}</div>
<script nonce="${nonce}">${result.ok ? 'setTimeout(function(){window.close()},1500)' : ''}</script></body></html>`);
  };

  private handleError(res: Response, error: any): void {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } });
      return;
    }
    console.error('FileSyncGoogle Controller error:', error);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default new FileSyncGoogleController();
