import { Router } from 'express';
import { initiateDeposit, checkDepositStatus, handleCallback, initiateWithdrawal, getPaymentHistory } from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';
import { depositValidation, withdrawalValidation, paginationValidation } from '../middleware/validation';

const router = Router();

// M-Pesa callback (public - called by Safaricom)
router.post('/mpesa/callback', handleCallback);

// Protected routes
router.use(authenticate);

router.post('/deposit', depositValidation, initiateDeposit);
router.get('/deposit/status/:checkoutRequestID', checkDepositStatus);
router.post('/withdrawal', withdrawalValidation, initiateWithdrawal);
router.get('/history', paginationValidation, getPaymentHistory);

export default router;
