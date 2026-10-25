import { Router } from 'express';
import {
  shareReportWithDoctor,
  revokeReportPermission,
  getRegisteredDoctors,
  listPatientAccessRequests,
  requestAccessByDoctor,
  respondToAccessRequest,
} from '../controllers/sharingController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// Directory of doctors (available to authenticated patients/doctors)
router.get('/doctors', authenticate, getRegisteredDoctors);

// Patient sharing actions
router.post('/grant', authenticate, requireRole(['patient']), shareReportWithDoctor);
router.post('/revoke', authenticate, requireRole(['patient']), revokeReportPermission);
router.get('/requests', authenticate, requireRole(['patient']), listPatientAccessRequests);
router.post('/requests/respond', authenticate, requireRole(['patient']), respondToAccessRequest);

// Doctor access request
router.post('/requests/create', authenticate, requireRole(['doctor']), requestAccessByDoctor);

export default router;
