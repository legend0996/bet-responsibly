import { Request, Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import mpesaService from '../services/mpesaService';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { generateTransactionRef } from '../utils/crypto';

/**
 * Initiate deposit (STK Push)
 */
export const initiateDeposit = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { phoneNumber, amount } = req.body;

  // Format phone number (remove leading 0 if present and add 254)
  let formattedPhone = phoneNumber.replace(/\s/g, '');
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '254' + formattedPhone.substring(1);
  }
  if (!formattedPhone.startsWith('254')) {
    formattedPhone = '254' + formattedPhone;
  }

  // Get min/max deposit from settings
  const [settings] = await pool.execute(
    'SELECT setting_value FROM admin_settings WHERE setting_key IN (?, ?)',
    ['min_deposit', 'max_deposit']
  );

  const settingsMap = new Map(
    (settings as any[]).map((s) => [s.setting_key, parseFloat(s.setting_value)])
  );

  const minDeposit = settingsMap.get('min_deposit') || 10;
  const maxDeposit = settingsMap.get('max_deposit') || 100000;

  if (amount < minDeposit || amount > maxDeposit) {
    throw new AppError(`Deposit amount must be between ${minDeposit} and ${maxDeposit} KES`, 400);
  }

  const accountReference = generateTransactionRef('DEP');

  const result = await mpesaService.initiateSTKPush(userId, {
    phoneNumber: formattedPhone,
    amount,
    accountReference,
    transactionDesc: 'Bet Responsibility Deposit',
  });

  logger.info('Deposit initiated:', {
    userId,
    amount,
    phoneNumber: formattedPhone,
    checkoutRequestID: result.checkoutRequestID,
  });

  res.json({
    success: true,
    message: 'Please check your phone and enter M-Pesa PIN to complete the payment',
    data: {
      checkoutRequestID: result.checkoutRequestID,
      merchantRequestID: result.merchantRequestID,
      customerMessage: result.customerMessage,
    },
  });
});

/**
 * Check deposit status
 */
export const checkDepositStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { checkoutRequestID } = req.params;

  const result = await mpesaService.checkStatus(checkoutRequestID);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Handle M-Pesa callback
 */
export const handleCallback = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  logger.info('M-Pesa callback received:', req.body);

  await mpesaService.handleCallback(req.body);

  // Always return success to M-Pesa
  res.json({
    ResultCode: 0,
    ResultDesc: 'Success',
  });
});

/**
 * Initiate withdrawal (B2C)
 */
export const initiateWithdrawal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { phoneNumber, amount } = req.body;

  // Format phone number
  let formattedPhone = phoneNumber.replace(/\s/g, '');
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '254' + formattedPhone.substring(1);
  }
  if (!formattedPhone.startsWith('254')) {
    formattedPhone = '254' + formattedPhone;
  }

  // Get min/max withdrawal from settings
  const [settings] = await pool.execute(
    'SELECT setting_value FROM admin_settings WHERE setting_key IN (?, ?)',
    ['min_withdrawal', 'max_withdrawal']
  );

  const settingsMap = new Map(
    (settings as any[]).map((s) => [s.setting_key, parseFloat(s.setting_value)])
  );

  const minWithdrawal = settingsMap.get('min_withdrawal') || 50;
  const maxWithdrawal = settingsMap.get('max_withdrawal') || 50000;

  if (amount < minWithdrawal || amount > maxWithdrawal) {
    throw new AppError(
      `Withdrawal amount must be between ${minWithdrawal} and ${maxWithdrawal} KES`,
      400
    );
  }

  // Check user balance
  const [users] = await pool.execute('SELECT balance FROM users WHERE id = ?', [userId]);
  const user = (users as any[])[0];

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const balance = parseFloat(user.balance);
  if (balance < amount) {
    throw new AppError('Insufficient balance', 400);
  }

  // Deduct balance and create pending transaction
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Update user balance
    await connection.execute(
      'UPDATE users SET balance = balance - ?, total_withdrawals = total_withdrawals + ? WHERE id = ?',
      [amount, amount, userId]
    );

    // Create transaction record
    const [transactionResult] = await connection.execute(
      `INSERT INTO transactions 
       (user_id, type, amount, balance_before, balance_after, description, status, mpesa_phone) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        userId,
        'withdrawal',
        amount,
        balance,
        balance - amount,
        'M-Pesa withdrawal',
        'pending',
        formattedPhone,
      ]
    );

    await connection.commit();

    const transactionId = (transactionResult as any)[0]?.id;
    logger.info('Withdrawal initiated:', {
      userId,
      amount,
      phoneNumber: formattedPhone,
      transactionId,
    });

    res.json({
      success: true,
      message: 'Withdrawal request submitted. You will receive the money shortly.',
      data: {
        transactionId,
        amount,
        phoneNumber: formattedPhone,
        status: 'pending',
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
 * Get payment history
 */
export const getPaymentHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const [payments] = await pool.execute(
    `SELECT * FROM mpesa_payments 
     WHERE user_id = ? 
     ORDER BY created_at DESC 
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  // Get total count
  const [countResult] = await pool.execute(
    'SELECT COUNT(*) as total FROM mpesa_payments WHERE user_id = ?',
    [userId]
  );
  const total = (countResult as any[])[0].total;

  res.json({
    success: true,
    data: {
      payments: (payments as any[]).map((p) => ({
        id: p.id,
        phoneNumber: p.phone_number,
        amount: parseFloat(p.amount),
        mpesaReceipt: p.mpesa_receipt,
        status: p.status,
        resultCode: p.result_code,
        resultDesc: p.result_desc,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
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
