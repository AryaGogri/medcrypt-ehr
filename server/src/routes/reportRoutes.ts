import { Router } from 'express';
import multer from 'multer';
import {
  uploadReport,
  listPatientReports,
  getReportDetails,
  verifyReportIntegrity,
  downloadReport,
  listDoctorSharedReports,
} from '../controllers/reportController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { MAX_FILE_SIZE_BYTES } from '../storage/fileStorage.js';

const router = Router();

// Configure multer for memory storage (never persist plaintext to disk!)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

// Patient endpoints
router.post('/upload', authenticate, requireRole(['patient']), upload.single('report_file'), uploadReport);
router.get('/patient-reports', authenticate, requireRole(['patient']), listPatientReports);

// Doctor endpoints
router.get('/doctor-shared', authenticate, requireRole(['doctor']), listDoctorSharedReports);

// Shared / Protected endpoints (enforces authorization inside controller)
router.get('/:id/details', authenticate, getReportDetails);
router.get('/:id/verify', authenticate, verifyReportIntegrity);
router.get('/:id/download', authenticate, downloadReport);

export default router;
