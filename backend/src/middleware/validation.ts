import { body, param, query, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/**
 * Handle validation errors
 */
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: errors.array().map(err => ({
        field: err.type === 'field' ? err.path : 'unknown',
        message: err.msg,
      })),
    });
    return;
  }
  next();
};

// Auth validations
export const registerValidation = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('phone')
    .trim()
    .matches(/^254[0-9]{9}$/)
    .withMessage('Phone number must be in format 254XXXXXXXXX'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  handleValidationErrors,
];

export const loginValidation = [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

// Bet validations
export const placeBetValidation = [
  body('amount')
    .isFloat({ min: 10, max: 10000 })
    .withMessage('Bet amount must be between 10 and 10000 KES'),
  body('panel')
    .isIn(['panel1', 'panel2'])
    .withMessage('Panel must be panel1 or panel2'),
  body('autoCashout')
    .optional()
    .isFloat({ min: 1.01, max: 1000 })
    .withMessage('Auto cashout must be between 1.01 and 1000'),
  handleValidationErrors,
];

export const cashoutValidation = [
  body('panel')
    .isIn(['panel1', 'panel2'])
    .withMessage('Panel must be panel1 or panel2'),
  handleValidationErrors,
];

// M-Pesa validations
export const depositValidation = [
  body('phoneNumber')
    .trim()
    .matches(/^254[0-9]{9}$/)
    .withMessage('Phone number must be in format 254XXXXXXXXX'),
  body('amount')
    .isFloat({ min: 10, max: 100000 })
    .withMessage('Deposit amount must be between 10 and 100000 KES'),
  handleValidationErrors,
];

export const withdrawalValidation = [
  body('phoneNumber')
    .trim()
    .matches(/^254[0-9]{9}$/)
    .withMessage('Phone number must be in format 254XXXXXXXXX'),
  body('amount')
    .isFloat({ min: 50, max: 50000 })
    .withMessage('Withdrawal amount must be between 50 and 50000 KES'),
  handleValidationErrors,
];

// Admin validations
export const updateSettingsValidation = [
  body('minDeposit')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Minimum deposit must be at least 1'),
  body('maxDeposit')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Maximum deposit must be at least 1'),
  body('minWithdrawal')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Minimum withdrawal must be at least 1'),
  body('maxWithdrawal')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Maximum withdrawal must be at least 1'),
  body('minBet')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Minimum bet must be at least 1'),
  body('maxBet')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Maximum bet must be at least 1'),
  handleValidationErrors,
];

export const addBalanceValidation = [
  body('userId').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('reason').optional().trim().isLength({ max: 255 }),
  handleValidationErrors,
];

// Chat validation
export const chatMessageValidation = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Message must be between 1 and 500 characters'),
  handleValidationErrors,
];

// Pagination validation
export const paginationValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors,
];
