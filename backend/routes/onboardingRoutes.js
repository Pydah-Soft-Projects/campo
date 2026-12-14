import express from 'express';
import {
  checkOrganizationCode,
  createOnboarding,
  getOnboardingConfigByCode,
  getOnboardings,
  getOnboardingStats,
  updateOnboarding,
  updateOnboardingStatus,
  addOnboardingNote,
  deleteOnboarding,
} from '../controllers/onboardingController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public: Check unique organization code, fetch configured portals by code & submit onboarding
router.get('/check-code/:code', checkOrganizationCode);
router.get('/config/:code', getOnboardingConfigByCode);
router.post('/', createOnboarding);

// Protected: Admin dashboard management endpoints
router.get('/', protect, getOnboardings);
router.get('/stats/summary', protect, getOnboardingStats);
router.put('/:id', protect, updateOnboarding);
router.patch('/:id/status', protect, updateOnboardingStatus);
router.post('/:id/notes', protect, addOnboardingNote);
router.delete('/:id', protect, deleteOnboarding);

export default router;
