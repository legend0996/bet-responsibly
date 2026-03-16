import { Router } from 'express';
import {
  getDashboardStats,
  getUsers,
  getUser,
  addBalance,
  toggleUserStatus,
  getRounds,
  getRound,
  getSettings,
  updateSettings,
  getAdminLogs,
  getTransactions,
} from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { paginationValidation, updateSettingsValidation, addBalanceValidation } from '../middleware/validation';

const router = Router();

// All admin routes require authentication and admin privileges
router.use(authenticate, requireAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Users
router.get('/users', paginationValidation, getUsers);
router.get('/users/:userId', getUser);
router.post('/users/:userId/balance', addBalanceValidation, addBalance);
router.put('/users/:userId/toggle-status', toggleUserStatus);

// Rounds
router.get('/rounds', paginationValidation, getRounds);
router.get('/rounds/:roundId', getRound);

// Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettingsValidation, updateSettings);

// Logs
router.get('/logs', paginationValidation, getAdminLogs);

// Transactions
router.get('/transactions', paginationValidation, getTransactions);

export default router;
