import { Router } from 'express';
import filesyncGoogleController from '../controllers/filesync-google.controller';
import authMiddleware from '../../../middlewares/auth.middleware';
import roleMiddleware from '../../../middlewares/role.middleware';

/** Đăng nhập Google (OAuth) cho kho Google Drive — /api/filesync/google */
export const createFileSyncGoogleRoutes = (): Router => {
  const router = Router();

  // Google chuyển hướng popup về đây — xác thực bằng state (JWT purpose "google_oauth"), không có Bearer
  router.get('/callback', filesyncGoogleController.callback);

  router.use(authMiddleware.requireAuth);
  router.get('/config', filesyncGoogleController.getConfig);
  // Kết nối tài khoản = thao tác ghi → admin hoặc user công ty
  router.post('/auth-url', roleMiddleware.requireWriteRole, filesyncGoogleController.getAuthUrl);
  router.get('/status/:nonce', roleMiddleware.requireWriteRole, filesyncGoogleController.getStatus);

  return router;
};

export default createFileSyncGoogleRoutes;
