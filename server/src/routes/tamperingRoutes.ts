import { Router } from 'express';
import {
  simulateTampering,
  restoreTamperedReport,
  getTamperingStatus,
} from '../controllers/tamperingController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Tampering simulation for academic demonstration
router.post('/simulate', authenticate, simulateTampering);
router.post('/restore', authenticate, restoreTamperedReport);
router.get('/status/:report_id', authenticate, getTamperingStatus);

export default router;
