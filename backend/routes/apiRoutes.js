import express from 'express';
import rateLimit from 'express-rate-limit';
import { body, param } from 'express-validator';

import { register, login, getMe } from '../controllers/authController.js';
import {
  getTransactions, createTransaction, exportTransactionsCsv,
  getTransactionById, updateTransaction, deleteTransaction
} from '../controllers/transactionController.js';
import { getDashboard, getAnalytics } from '../controllers/dashboardController.js';
import { getAccounts, createAccount, updateAccount, deleteAccount } from '../controllers/accountController.js';
import { getBudgets, upsertBudget, deleteBudget } from '../controllers/budgetController.js';
import { getGoals, createGoal, updateGoal, deleteGoal } from '../controllers/goalController.js';
import { getRecurring, createRecurring, deleteRecurring } from '../controllers/recurringController.js';

import auth from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { processDue } from '../utils/recurring.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

const safeId = param('id').isMongoId();
const accountTypes = ['Cash', 'Bank Account', 'Credit Card', 'Wallet', 'Savings'];
const transactionTypes = ['Income', 'Expense'];

router.post(
  '/auth/register',
  authLimiter,
  body('name').trim().isLength({ min: 2, max: 80 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8, max: 100 }),
  validate,
  asyncHandler(register)
);

router.post(
  '/auth/login',
  authLimiter,
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate,
  asyncHandler(login)
);

// Everything below this point requires a valid logged-in user.
router.use(auth);
router.use(asyncHandler(async (req, res, next) => {
  await processDue(req.user._id);
  next();
}));

router.get('/auth/me',asyncHandler(getMe));

// Transactions
router.get('/transactions/export/csv', asyncHandler(exportTransactionsCsv));
router.get('/transactions', asyncHandler(getTransactions));
router.post(
  '/transactions',
  body('amount').isFloat({ gt: 0 }),
  body('type').isIn(transactionTypes),
  body('category').trim().isLength({ min: 1, max: 60 }),
  body('account').isMongoId(),
  body('note').optional().isString().isLength({ max: 250 }),
  body('date').optional().isISO8601(),
  body('recurring').optional().isBoolean(),
  validate,
  asyncHandler(createTransaction)
);
router.get('/transactions/:id', safeId, validate, asyncHandler(getTransactionById));
router.put(
  '/transactions/:id',
  safeId,
  body('amount').optional().isFloat({ gt: 0 }),
  body('type').optional().isIn(transactionTypes),
  body('category').optional().trim().isLength({ min: 1, max: 60 }),
  body('account').optional().isMongoId(),
  body('note').optional().isString().isLength({ max: 250 }),
  body('date').optional().isISO8601(),
  body('recurring').optional().isBoolean(),
  validate,
  asyncHandler(updateTransaction)
);
router.delete('/transactions/:id', safeId, validate, asyncHandler(deleteTransaction));

// Dashboard and analytics
router.get('/dashboard', asyncHandler(getDashboard));
router.get('/analytics', asyncHandler(getAnalytics));

// Accounts
router.get('/accounts', asyncHandler(getAccounts));
router.post(
  '/accounts',
  body('name').trim().isLength({ min: 1, max: 60 }),
  body('type').isIn(accountTypes),
  validate,
  asyncHandler(createAccount)
);
router.put(
  '/accounts/:id',
  safeId,
  body('name').optional().trim().isLength({ min: 1, max: 60 }),
  body('type').optional().isIn(accountTypes),
  validate,
  asyncHandler(updateAccount)
);
router.delete('/accounts/:id', safeId, validate, asyncHandler(deleteAccount));

// Budgets
router.get('/budgets', asyncHandler(getBudgets));
router.post(
  '/budgets',
  body('amount').isFloat({ gt: 0 }),
  body('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/),
  body('category').optional().isString().isLength({ max: 60 }),
  validate,
  asyncHandler(upsertBudget)
);
router.delete('/budgets/:id', safeId, validate, asyncHandler(deleteBudget));

// Savings goals
router.get('/goals', asyncHandler(getGoals));
router.post(
  '/goals',
  body('name').trim().isLength({ min: 1, max: 80 }),
  body('targetAmount').isFloat({ gt: 0 }),
  body('currentAmount').optional().isFloat({ min: 0 }),
  body('targetDate').optional().isISO8601(),
  validate,
  asyncHandler(createGoal)
);
router.put(
  '/goals/:id',
  safeId,
  body('name').optional().trim().isLength({ min: 1, max: 80 }),
  body('targetAmount').optional().isFloat({ gt: 0 }),
  body('currentAmount').optional().isFloat({ min: 0 }),
  body('targetDate').optional().isISO8601(),
  validate,
  asyncHandler(updateGoal)
);
router.delete('/goals/:id', safeId, validate, asyncHandler(deleteGoal));

// Recurring transactions
router.get('/recurring', asyncHandler(getRecurring));
router.post(
  '/recurring',
  body('amount').isFloat({ gt: 0 }),
  body('type').isIn(transactionTypes),
  body('category').trim().isLength({ min: 1, max: 60 }),
  body('account').isMongoId(),
  body('frequency').isIn(['Daily', 'Weekly', 'Monthly', 'Yearly']),
  body('nextDate').isISO8601(),
  validate,
  asyncHandler(createRecurring)
);
router.delete('/recurring/:id', safeId, validate, asyncHandler(deleteRecurring));

export default router;
