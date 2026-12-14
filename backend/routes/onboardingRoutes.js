import express from 'express';
import {
  checkOrganizationCode,
  createOnboarding,
  getOnboardings,
  getOnboardingStats,
  updateOnboardingStatus,
  addOnboardingNote,
  deleteOnboarding,
} from '../controllers/onboardingController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public: Check unique organization code & submit client onboarding configuration
router.get('/check-code/:code', checkOrganizationCode);
router.post('/', createOnboarding);

// Protected: Admin dashboard management endpoints
router.get('/', protect, getOnboardings);
router.get('/stats/summary', protect, getOnboardingStats);
router.patch('/:id/status', protect, updateOnboardingStatus);
router.post('/:id/notes', protect, addOnboardingNote);
router.delete('/:id', protect, deleteOnboarding);

export default router;
