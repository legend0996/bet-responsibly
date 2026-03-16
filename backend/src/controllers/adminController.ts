import { Request, Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { asyncHandler, AppError } from '../middleware/errorHandler';

/**
 * Get dashboard statistics
 */
export const getDashboardStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  // Total users
  const [userStats] = await pool.execute(`
    SELECT 
      COUNT(*) as total_users,
      SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) as active_users,
      SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END) as inactive_users,
      SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as new_users_today
    FROM users 
    WHERE is_admin = false
  `);

  // Total deposits and withdrawals
  const [transactionStats] = await pool.execute(`
    SELECT 
      SUM(CASE WHEN type = 'deposit' AND status = 'completed' THEN amount ELSE 0 END) as total_deposits,
      SUM(CASE WHEN type = 'withdrawal' AND status = 'completed' THEN amount ELSE 0 END) as total_withdrawals,
      SUM(CASE WHEN type = 'deposit' AND status = 'completed' AND DATE(created_at) = CURDATE() THEN amount ELSE 0 END) as deposits_today,
      SUM(CASE WHEN type = 'withdrawal' AND status = 'completed' AND DATE(created_at) = CURDATE() THEN amount ELSE 0 END) as withdrawals_today
    FROM transactions
  `);

  // Total bets and wins
  const [betStats] = await pool.execute(`
    SELECT 
      SUM(bet_amount) as total_bets,
      SUM(CASE WHEN status = 'cashed_out' THEN cashout_amount ELSE 0 END) as total_payouts,
      COUNT(*) as total_bet_count,
      SUM(CASE WHEN DATE(created_at) = CURDATE() THEN bet_amount ELSE 0 END) as bets_today
    FROM bets
  `);

  // Recent rounds
  const [recentRounds] = await pool.execute(`
    SELECT 
      round_id, 
      crash_point, 
      total_bets, 
      total_bet_amount, 
      total_payout,
      started_at 
    FROM game_rounds 
    WHERE status = 'crashed' 
    ORDER BY started_at DESC 
    LIMIT 10
  `);

  // Online users (users who logged in within last 15 minutes)
  const [onlineUsers] = await pool.execute(`
    SELECT COUNT(*) as online_users 
    FROM users 
    WHERE last_login >= DATE_SUB(NOW(), INTERVAL 15 MINUTE) 
    AND is_active = true
  `);

  res.json({
    success: true,
    data: {
      users: {
        total: (userStats as any[])[0].total_users,
        active: (userStats as any[])[0].active_users,
        inactive: (userStats as any[])[0].inactive_users,
        newToday: (userStats as any[])[0].new_users_today,
        online: (onlineUsers as any[])[0].online_users,
      },
      transactions: {
        totalDeposits: parseFloat((transactionStats as any[])[0].total_deposits) || 0,
        totalWithdrawals: parseFloat((transactionStats as any[])[0].total_withdrawals) || 0,
        depositsToday: parseFloat((transactionStats as any[])[0].deposits_today) || 0,
        withdrawalsToday: parseFloat((transactionStats as any[])[0].withdrawals_today) || 0,
      },
      bets: {
        totalBets: parseFloat((betStats as any[])[0].total_bets) || 0,
        totalPayouts: parseFloat((betStats as any[])[0].total_payouts) || 0,
        totalBetCount: (betStats as any[])[0].total_bet_count || 0,
        betsToday: parseFloat((betStats as any[])[0].bets_today) || 0,
        profit:
          (parseFloat((betStats as any[])[0].total_bets) || 0) -
          (parseFloat((betStats as any[])[0].total_payouts) || 0),
      },
      recentRounds: (recentRounds as any[]).map((r) => ({
        roundId: r.round_id,
        crashPoint: parseFloat(r.crash_point),
        totalBets: r.total_bets,
        totalBetAmount: parseFloat(r.total_bet_amount),
        totalPayout: parseFloat(r.total_payout),
        startedAt: r.started_at,
      })),
    },
  });
});

/**
 * Get all users
 */
export const getUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const search = req.query.search as string;
  const status = req.query.status as string;

  let query = `
    SELECT id, username, email, phone, balance, total_deposits, total_withdrawals, 
           total_bets, total_wins, is_active, created_at, last_login 
    FROM users 
    WHERE is_admin = false
  `;
  const params: any[] = [];

  if (search) {
    query += ' AND (username LIKE ? OR email LIKE ? OR phone LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status === 'active') {
    query += ' AND is_active = true';
  } else if (status === 'inactive') {
    query += ' AND is_active = false';
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const [users] = await pool.execute(query, params);

  // Get total count
  let countQuery = 'SELECT COUNT(*) as total FROM users WHERE is_admin = false';
  const countParams: any[] = [];

  if (search) {
    countQuery += ' AND (username LIKE ? OR email LIKE ? OR phone LIKE ?)';
    countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status === 'active') {
    countQuery += ' AND is_active = true';
  } else if (status === 'inactive') {
    countQuery += ' AND is_active = false';
  }

  const [countResult] = await pool.execute(countQuery, countParams);
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      users: (users as any[]).map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        phone: u.phone,
        balance: parseFloat(u.balance),
        totalDeposits: parseFloat(u.total_deposits),
        totalWithdrawals: parseFloat(u.total_withdrawals),
        totalBets: parseFloat(u.total_bets),
        totalWins: parseFloat(u.total_wins),
        isActive: u.is_active === 1,
        createdAt: u.created_at,
        lastLogin: u.last_login,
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
 * Get single user details
 */
export const getUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;

  const [users] = await pool.execute(
    `SELECT id, username, email, phone, balance, total_deposits, total_withdrawals, 
            total_bets, total_wins, is_active, created_at, last_login 
     FROM users WHERE id = ? AND is_admin = false`,
    [userId]
  );

  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Get recent transactions
  const [transactions] = await pool.execute(
    `SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
    [userId]
  );

  // Get recent bets
  const [bets] = await pool.execute(
    `SELECT b.*, gr.round_id, gr.crash_point 
     FROM bets b 
     JOIN game_rounds gr ON b.round_id = gr.id 
     WHERE b.user_id = ? 
     ORDER BY b.created_at DESC LIMIT 10`,
    [userId]
  );

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        balance: parseFloat(user.balance),
        totalDeposits: parseFloat(user.total_deposits),
        totalWithdrawals: parseFloat(user.total_withdrawals),
        totalBets: parseFloat(user.total_bets),
        totalWins: parseFloat(user.total_wins),
        isActive: user.is_active === 1,
        createdAt: user.created_at,
        lastLogin: user.last_login,
      },
      recentTransactions: (transactions as any[]).map((t) => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount),
        status: t.status,
        createdAt: t.created_at,
      })),
      recentBets: (bets as any[]).map((b) => ({
        id: b.id,
        roundId: b.round_id,
        betAmount: parseFloat(b.bet_amount),
        cashedOutAt: b.cashed_out_at ? parseFloat(b.cashed_out_at) : null,
        cashoutAmount: b.cashout_amount ? parseFloat(b.cashout_amount) : null,
        status: b.status,
        crashPoint: parseFloat(b.crash_point),
        createdAt: b.created_at,
      })),
    },
  });
});

/**
 * Add balance to user
 */
export const addBalance = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { amount, reason } = req.body;
  const adminId = req.user!.userId;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Get user
    const [users] = await connection.execute(
      'SELECT balance FROM users WHERE id = ? AND is_admin = false FOR UPDATE',
      [userId]
    );

    const user = (users as any[])[0];
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const balanceBefore = parseFloat(user.balance);
    const balanceAfter = balanceBefore + amount;

    // Update user balance
    await connection.execute(
      'UPDATE users SET balance = ?, total_deposits = total_deposits + ? WHERE id = ?',
      [balanceAfter, amount, userId]
    );

    // Create transaction
    await connection.execute(
      `INSERT INTO transactions 
       (user_id, type, amount, balance_before, balance_after, description, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'bonus', amount, balanceBefore, balanceAfter, reason || 'Admin bonus', 'completed']
    );

    // Log admin action
    await connection.execute(
      `INSERT INTO admin_logs (admin_id, action, target_user_id, details) 
       VALUES (?, ?, ?, ?)`,
      [
        adminId,
        'add_balance',
        userId,
        JSON.stringify({ amount, reason }),
      ]
    );

    await connection.commit();

    logger.info('Balance added by admin:', { adminId, userId, amount });

    res.json({
      success: true,
      message: `Successfully added ${amount} KES to user balance`,
      data: {
        userId,
        amount,
        balanceBefore,
        balanceAfter,
      },
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

/**
 * Toggle user status (activate/deactivate)
 */
export const toggleUserStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const adminId = req.user!.userId;

  const [users] = await pool.execute(
    'SELECT is_active FROM users WHERE id = ? AND is_admin = false',
    [userId]
  );

  const user = (users as any[])[0];
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const newStatus = !user.is_active;

  await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, userId]);

  // Log admin action
  await pool.execute(
    `INSERT INTO admin_logs (admin_id, action, target_user_id, details) 
     VALUES (?, ?, ?, ?)`,
    [
      adminId,
      newStatus ? 'activate_user' : 'deactivate_user',
      userId,
      JSON.stringify({ previousStatus: user.is_active, newStatus }),
    ]
  );

  logger.info('User status changed by admin:', { adminId, userId, newStatus });

  res.json({
    success: true,
    message: `User ${newStatus ? 'activated' : 'deactivated'} successfully`,
    data: {
      userId,
      isActive: newStatus,
    },
  });
});

/**
 * Get all game rounds
 */
export const getRounds = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const [rounds] = await pool.execute(
    `SELECT * FROM game_rounds ORDER BY started_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  // Get total count
  const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM game_rounds');
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      rounds: (rounds as any[]).map((r) => ({
        id: r.id,
        roundId: r.round_id,
        crashPoint: parseFloat(r.crash_point),
        serverSeedHash: r.server_seed_hash,
        status: r.status,
        totalBets: r.total_bets,
        totalBetAmount: parseFloat(r.total_bet_amount),
        totalPayout: parseFloat(r.total_payout),
        startedAt: r.started_at,
        crashedAt: r.crashed_at,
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
 * Get round details with all bets
 */
export const getRound = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { roundId } = req.params;

  const [rounds] = await pool.execute('SELECT * FROM game_rounds WHERE round_id = ?', [roundId]);

  const round = (rounds as any[])[0];
  if (!round) {
    throw new AppError('Round not found', 404);
  }

  // Get all bets for this round
  const [bets] = await pool.execute(
    `SELECT b.*, u.username 
     FROM bets b 
     JOIN users u ON b.user_id = u.id 
     WHERE b.round_id = ?
     ORDER BY b.created_at DESC`,
    [round.id]
  );

  res.json({
    success: true,
    data: {
      round: {
        id: round.id,
        roundId: round.round_id,
        crashPoint: parseFloat(round.crash_point),
        serverSeedHash: round.server_seed_hash,
        clientSeed: round.client_seed,
        nonce: round.nonce,
        status: round.status,
        totalBets: round.total_bets,
        totalBetAmount: parseFloat(round.total_bet_amount),
        totalPayout: parseFloat(round.total_payout),
        startedAt: round.started_at,
        crashedAt: round.crashed_at,
      },
      bets: (bets as any[]).map((b) => ({
        id: b.id,
        username: b.username,
        panel: b.panel,
        betAmount: parseFloat(b.bet_amount),
        autoCashout: b.auto_cashout ? parseFloat(b.auto_cashout) : null,
        cashedOutAt: b.cashed_out_at ? parseFloat(b.cashed_out_at) : null,
        cashoutAmount: b.cashout_amount ? parseFloat(b.cashout_amount) : null,
        status: b.status,
        createdAt: b.created_at,
      })),
    },
  });
});

/**
 * Get settings
 */
export const getSettings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const [settings] = await pool.execute('SELECT * FROM admin_settings');

  const settingsMap: Record<string, any> = {};
  (settings as any[]).forEach((s) => {
    settingsMap[s.setting_key] = {
      value: s.setting_value,
      description: s.description,
      updatedAt: s.updated_at,
    };
  });

  res.json({
    success: true,
    data: settingsMap,
  });
});

/**
 * Update settings
 */
export const updateSettings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const updates = req.body;
  const adminId = req.user!.userId;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const [key, value] of Object.entries(updates)) {
      await connection.execute(
        `UPDATE admin_settings 
         SET setting_value = ?, updated_at = NOW(), updated_by = ? 
         WHERE setting_key = ?`,
        [value, adminId, key]
      );
    }

    // Log admin action
    await connection.execute(
      `INSERT INTO admin_logs (admin_id, action, details) VALUES (?, ?, ?)`,
      [adminId, 'update_settings', JSON.stringify(updates)]
    );

    await connection.commit();

    logger.info('Settings updated by admin:', { adminId, updates });

    res.json({
      success: true,
      message: 'Settings updated successfully',
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

/**
 * Get admin logs
 */
export const getAdminLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const [logs] = await pool.execute(
    `SELECT al.*, u.username as admin_username, tu.username as target_username 
     FROM admin_logs al 
     JOIN users u ON al.admin_id = u.id 
     LEFT JOIN users tu ON al.target_user_id = tu.id 
     ORDER BY al.created_at DESC 
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  // Get total count
  const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM admin_logs');
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      logs: (logs as any[]).map((l) => ({
        id: l.id,
        adminUsername: l.admin_username,
        action: l.action,
        targetUsername: l.target_username,
        details: l.details,
        ipAddress: l.ip_address,
        createdAt: l.created_at,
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
 * Get all transactions
 */
export const getTransactions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const type = req.query.type as string;

  let query = `
    SELECT t.*, u.username 
    FROM transactions t 
    JOIN users u ON t.user_id = u.id 
    WHERE 1=1
  `;
  const params: any[] = [];

  if (type) {
    query += ' AND t.type = ?';
    params.push(type);
  }

  query += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const [transactions] = await pool.execute(query, params);

  // Get total count
  let countQuery = 'SELECT COUNT(*) as total FROM transactions t WHERE 1=1';
  const countParams: any[] = [];

  if (type) {
    countQuery += ' AND t.type = ?';
    countParams.push(type);
  }

  const [countResult] = await pool.execute(countQuery, countParams);
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      transactions: (transactions as any[]).map((t) => ({
        id: t.id,
        username: t.username,
        type: t.type,
        amount: parseFloat(t.amount),
        balanceBefore: parseFloat(t.balance_before),
        balanceAfter: parseFloat(t.balance_after),
        reference: t.reference,
        description: t.description,
        status: t.status,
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
