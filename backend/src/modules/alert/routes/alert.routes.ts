import { Router } from "express";
import { AlertController } from "../controllers/alert.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";

export const createAlertRoutes = (): Router => {
  const router = Router();
  const controller = new AlertController();

  router.use(authMiddleware.requireAuth);

  router.get("/", controller.getAll);
  router.get("/unread-count", controller.getUnreadCount);
  router.get("/stats", controller.getStats);
  router.patch("/:id/read", controller.markAsRead);
  router.patch("/read-all", controller.markAllAsRead);
  router.patch("/:id/dismiss", controller.dismiss);

  return router;
};

export default createAlertRoutes;
