import { Router } from 'express';
import { getBalance, getTransactions, getBets, getGameHistory, verifyGame, getLeaderboard } from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { paginationValidation } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/balance', getBalance);
router.get('/transactions', paginationValidation, getTransactions);
router.get('/bets', paginationValidation, getBets);
router.get('/game-history', getGameHistory);
router.get('/verify-game/:roundId', verifyGame);
router.get('/leaderboard', getLeaderboard);

export default router;
