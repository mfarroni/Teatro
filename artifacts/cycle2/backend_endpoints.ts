// Backend endpoints for theatre management (Express + TypeScript)
import { Request, Response, NextFunction } from 'express';
import { TheatreService } from '../services/theatreService';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const theatreService = new TheatreService();

// DELETE /teatri/:id
export const deleteTheatre = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // soft delete: set deleted_at
    await theatreService.softDeleteTheatre(Number(id));
    res.status(200).json({ message: 'Teatre marked as deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /teatri (recreate)
export const recreateTheatre = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { originalId } = req.body; // ID of theatre to replicate
    const newTheatre = await theatreService.recreateTheatre(Number(originalId));
    res.status(201).json(newTheatre);
  } catch (err) {
    next(err);
  }
};

// Middleware
export const theatreRoutes = (router) => {
  router.delete('/teatri/:id', authMiddleware, adminMiddleware, deleteTheatre);
  router.post('/teatri', authMiddleware, adminMiddleware, recreateTheatre);
};