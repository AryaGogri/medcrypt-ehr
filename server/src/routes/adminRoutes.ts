import { Router } from 'express';
import {
  getDashboardStats,
  listAllUsers,
  toggleUserActive,
  listAuditLogs,
} from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// All routes require 'admin' role
router.use(authenticate, requireRole(['admin']));

router.get('/stats', getDashboardStats);
router.get('/users', listAllUsers);
router.post('/users/toggle-active', toggleUserActive);
router.get('/audit-logs', listAuditLogs);

export default router;
