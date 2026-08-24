import { Request, Response, NextFunction } from "express";
import twoFactorService from "../services/two-factor.service";
import User from "../../../database/models/User";

/**
 * Two-Factor Authentication Controller
 */
export class TwoFactorController {
  /**
   * POST /api/auth/2fa/setup
   * Setup 2FA - Generate QR code and backup codes
   */
  setup = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        });
        return;
      }

      // Get user email
      const user = await User.findByPk(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          error: { code: "NOT_FOUND", message: "User not found" },
        });
        return;
      }

      const result = await twoFactorService.setup(userId, (user as any).email);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/auth/2fa/verify
   * Verify TOTP code and enable 2FA
   */
  verify = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        });
        return;
      }

      const { code } = req.body;
      const status = await twoFactorService.verifyAndEnable(userId, code);
      res.json({
        success: true,
        data: status,
        message: "2FA enabled successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/auth/2fa/disable
   * Disable 2FA
   */
  disable = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        });
        return;
      }

      const { password, code } = req.body;
      await twoFactorService.disable(userId, password, code);
      res.json({
        success: true,
        message: "2FA disabled successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/auth/2fa/status
   * Get 2FA status
   */
  status = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        });
        return;
      }

      const status = await twoFactorService.getStatus(userId);
      res.json({ success: true, data: status });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/auth/2fa/backup-codes/regenerate
   * Regenerate backup codes
   */
  regenerateBackupCodes = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        });
        return;
      }

      const codes = await twoFactorService.regenerateBackupCodes(userId);
      res.json({
        success: true,
        data: { backupCodes: codes },
        message: "Backup codes regenerated successfully",
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new TwoFactorController();
