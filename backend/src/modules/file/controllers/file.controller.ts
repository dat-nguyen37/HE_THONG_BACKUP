import { Request, Response } from 'express';
import fileService from '../services/file.service';
import { ApiResponse, AppError } from '../../auth/types/auth.types';
import fs from 'fs';

/**
 * File Controller
 */
export class FileController {
  getDirectories = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const result = await fileService.getDirectories(userId, page, limit);
      res.status(200).json({ success: true, data: result } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getFilesByConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const result = await fileService.getFilesByConnection(userId, req.params.connectionId, page, limit);
      res.status(200).json({ success: true, data: result } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getTree = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const tree = await fileService.getTree(userId);
      res.status(200).json({ success: true, data: tree } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const result = await fileService.getAll(userId, {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        search: req.query.search as string,
        connectionId: req.query.connectionId as string,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as any,
      });
      res.status(200).json({ success: true, data: result } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const file = await fileService.getById(req.params.id, userId);
      res.status(200).json({ success: true, data: file } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  download = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const { url, filename } = await fileService.getDownloadUrl(req.params.id, userId);
      if (url.startsWith('/api/files/')) {
        const file = await fileService.getById(req.params.id, userId);
        if (file.filePath && fs.existsSync(file.filePath)) { res.download(file.filePath, file.filename); return; }
      }
      res.status(200).json({ success: true, data: { url, filename } } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      await fileService.delete(req.params.id, userId);
      res.status(200).json({ success: true, data: { message: 'File deleted successfully' } } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  deleteByConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const deletedCount = await fileService.deleteByConnection(req.params.connectionId, userId);
      res.status(200).json({ success: true, data: { deletedCount, message: `Deleted ${deletedCount} files` } } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  applyRetention = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const results = await fileService.applyRetention(userId);
      res.status(200).json({ success: true, data: results } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }); return; }
      const stats = await fileService.getStats(userId);
      res.status(200).json({ success: true, data: stats } as ApiResponse);
    } catch (error) { this.handleError(res, error); }
  };

  private handleError(res: Response, error: any): void {
    console.error('File error:', error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } });
      return;
    }
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default new FileController();
