import express from 'express';
import { authMiddleware, optionalAuth, requireRole } from '../middleware/auth.js';
import {
  compareListings,
  createListing,
  deleteListing,
  getListingById,
  getListings,
  getMarketplaceStats,
  reportListing,
  saveListing,
  updateListing,
} from '../controllers/listingController.js';

const router = express.Router();

router.get('/', getListings);
router.get('/stats', getMarketplaceStats);
router.get('/compare', compareListings);
router.get('/:id', optionalAuth, getListingById);
router.post('/', authMiddleware, requireRole('landlord'), createListing);
router.put('/:id', authMiddleware, requireRole('landlord', 'admin'), updateListing);
router.delete('/:id', authMiddleware, requireRole('landlord', 'admin'), deleteListing);
router.post('/:id/save', authMiddleware, saveListing);
router.post('/:id/report', optionalAuth, reportListing);

export default router;
