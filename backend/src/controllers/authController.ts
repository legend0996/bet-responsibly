import { Request, Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { generateToken } from '../middleware/auth';
import { hashPassword, comparePassword } from '../utils/crypto';
import { asyncHandler, AppError } from '../middleware/errorHandler';

/**
 * Register new user
 */
export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { username, email, phone, password } = req.body;

  // Check if username exists
  const [existingUsers] = await pool.execute(
    'SELECT id FROM users WHERE username = ? OR email = ? OR phone = ?',
    [username, email, phone]
  );

  if ((existingUsers as any[]).length > 0) {
    throw new AppError('Username, email, or phone already exists', 400);
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create user
  const [result] = await pool.execute(
    `INSERT INTO users (username, email, phone, password_hash, balance) 
     VALUES (?, ?, ?, ?, 0) RETURNING id`,
    [username, email, phone, passwordHash]
  );

  const userId = (result as any)[0]?.id; 

  // Generate token
  const token = generateToken({
    userId,
    username,
    isAdmin: false,
  });

  logger.info('New user registered:', { userId, username, email });

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: {
        id: userId,
        username,
        email,
        phone,
        balance: 0,
        isAdmin: false,
      },
      token,
    },
  });
});

/**
 * Login user
 */
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body;

  // Find user
  const [users] = await pool.execute(
    `SELECT id, username, email, phone, password_hash, balance, is_admin, is_active 
     FROM users WHERE username = ? OR email = ? OR phone = ?`,
    [username, username, username]
  );

  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  if (!user.is_active) {
    throw new AppError('Account is deactivated', 403);
  }

  // Verify password
  const isValidPassword = await comparePassword(password, user.password_hash);

  if (!isValidPassword) {
    throw new AppError('Invalid credentials', 401);
  }

  // Update last login
  await pool.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

  // Generate token
  const token = generateToken({
    userId: user.id,
    username: user.username,
    isAdmin: user.is_admin === 1,
  });

  logger.info('User logged in:', { userId: user.id, username: user.username });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        balance: parseFloat(user.balance),
        isAdmin: user.is_admin === 1,
      },
      token,
    },
  });
});

/**
 * Get current user profile
 */
export const getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const [users] = await pool.execute(
    `SELECT id, username, email, phone, balance, total_deposits, total_withdrawals, 
            total_bets, total_wins, is_admin, created_at, last_login 
     FROM users WHERE id = ?`,
    [userId]
  );

  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    data: {
      id: user.id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      balance: parseFloat(user.balance),
      totalDeposits: parseFloat(user.total_deposits),
      totalWithdrawals: parseFloat(user.total_withdrawals),
      totalBets: parseFloat(user.total_bets),
      totalWins: parseFloat(user.total_wins),
      isAdmin: user.is_admin === 1,
      createdAt: user.created_at,
      lastLogin: user.last_login,
    },
  });
});

/**
 * Update user profile
 */
export const updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { email, phone } = req.body;

  // Check if email or phone already exists
  if (email || phone) {
    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE (email = ? OR phone = ?) AND id != ?',
      [email, phone, userId]
    );

    if ((existingUsers as any[]).length > 0) {
      throw new AppError('Email or phone already exists', 400);
    }
  }

  // Build update query
  const updates: string[] = [];
  const values: any[] = [];

  if (email) {
    updates.push('email = ?');
    values.push(email);
  }

  if (phone) {
    updates.push('phone = ?');
    values.push(phone);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  values.push(userId);

  await pool.execute(
    `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`,
    values
  );

  res.json({
    success: true,
    message: 'Profile updated successfully',
  });
});

/**
 * Change password
 */
export const changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { currentPassword, newPassword } = req.body;

  // Get current password hash
  const [users] = await pool.execute(
    'SELECT password_hash FROM users WHERE id = ?',
    [userId]
  );

  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Verify current password
  const isValidPassword = await comparePassword(currentPassword, user.password_hash);

  if (!isValidPassword) {
    throw new AppError('Current password is incorrect', 400);
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password
  await pool.execute(
    'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
    [newPasswordHash, userId]
  );

  logger.info('Password changed:', { userId });

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

/**
 * Logout user (optional - for token blacklisting)
 */
export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  // In a more complex system, you might want to blacklist the token
  // For now, just return success and let client remove token

  res.json({
    success: true,
    message: 'Logout successful',
  });
});
