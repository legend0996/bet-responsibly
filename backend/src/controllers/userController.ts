import { Request, Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { asyncHandler, AppError } from '../middleware/errorHandler';

/**
 * Get user balance
 */
export const getBalance = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const [users] = await pool.execute(
    'SELECT balance FROM users WHERE id = ?',
    [userId]
  );

  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    data: {
      balance: parseFloat(user.balance),
    },
  });
});

/**
 * Get user transactions
 */
export const getTransactions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const type = req.query.type as string;

  let query = 'SELECT * FROM transactions WHERE user_id = ?';
  const params: any[] = [userId];

  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const [transactions] = await pool.execute(query, params);

  // Get total count
  let countQuery = 'SELECT COUNT(*) as total FROM transactions WHERE user_id = ?';
  const countParams: any[] = [userId];

  if (type) {
    countQuery += ' AND type = ?';
    countParams.push(type);
  }

  const [countResult] = await pool.execute(countQuery, countParams);
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      transactions: (transactions as any[]).map((t) => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount),
        balanceBefore: parseFloat(t.balance_before),
        balanceAfter: parseFloat(t.balance_after),
        reference: t.reference,
        description: t.description,
        status: t.status,
        mpesaReceipt: t.mpesa_receipt,
        createdAt: t.created_at,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * Get user bets
 */
export const getBets = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const [bets] = await pool.execute(
    `SELECT b.*, gr.round_id, gr.crash_point 
     FROM bets b 
     JOIN game_rounds gr ON b.round_id = gr.id 
     WHERE b.user_id = ? 
     ORDER BY b.created_at DESC 
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  // Get total count
  const [countResult] = await pool.execute(
    'SELECT COUNT(*) as total FROM bets WHERE user_id = ?',
    [userId]
  );
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      bets: (bets as any[]).map((b) => ({
        id: b.id,
        roundId: b.round_id,
        roundIdentifier: b.round_id,
        panel: b.panel,
        betAmount: parseFloat(b.bet_amount),
        autoCashout: b.auto_cashout ? parseFloat(b.auto_cashout) : null,
        cashedOutAt: b.cashed_out_at ? parseFloat(b.cashed_out_at) : null,
        cashoutAmount: b.cashout_amount ? parseFloat(b.cashout_amount) : null,
        status: b.status,
        crashPoint: parseFloat(b.crash_point),
        createdAt: b.created_at,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * Get game history (all rounds)
 */
export const getGameHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const limit = parseInt(req.query.limit as string) || 50;

  const [rounds] = await pool.execute(
    `SELECT round_id, crash_point, server_seed_hash, client_seed, nonce, started_at, crashed_at 
     FROM game_rounds 
     WHERE status = 'crashed' 
     ORDER BY started_at DESC 
     LIMIT ?`,
    [limit]
  );

  res.json({
    success: true,
    data: {
      history: (rounds as any[]).map((r) => ({
        roundId: r.round_id,
        crashPoint: parseFloat(r.crash_point),
        serverSeedHash: r.server_seed_hash,
        clientSeed: r.client_seed,
        nonce: r.nonce,
        startedAt: r.started_at,
        crashedAt: r.crashed_at,
      })),
    },
  });
});

/**
 * Verify game result (provably fair)
 */
export const verifyGame = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { roundId } = req.params;

  const [rounds] = await pool.execute(
    `SELECT round_id, crash_point, server_seed, server_seed_hash, client_seed, nonce 
     FROM game_rounds 
     WHERE round_id = ? AND status = 'crashed'`,
    [roundId]
  );

  const round = (rounds as any[])[0];

  if (!round) {
    throw new AppError('Round not found', 404);
  }

  res.json({
    success: true,
    data: {
      roundId: round.round_id,
      crashPoint: parseFloat(round.crash_point),
      serverSeed: round.server_seed,
      serverSeedHash: round.server_seed_hash,
      clientSeed: round.client_seed,
      nonce: round.nonce,
      message: 'You can verify this result using the provably fair algorithm',
    },
  });
});

/**
 * Get leaderboard (top winners)
 */
export const getLeaderboard = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const limit = parseInt(req.query.limit as string) || 10;

  const [users] = await pool.execute(
    `SELECT username, total_wins, total_bets 
     FROM users 
     WHERE is_active = true AND is_admin = false 
     ORDER BY total_wins DESC 
     LIMIT ?`,
    [limit]
  );

  res.json({
    success: true,
    data: {
      leaderboard: (users as any[]).map((u, index) => ({
        rank: index + 1,
        username: u.username,
        totalWins: parseFloat(u.total_wins),
        totalBets: parseFloat(u.total_bets),
      })),
    },
  });
});
