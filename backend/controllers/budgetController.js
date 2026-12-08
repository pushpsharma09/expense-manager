
import mongoose from 'mongoose';
import { Budget, Transaction } from '../models/index.js';

// Validate YYYY-MM format and ensure month is between 01 and 12.
const isValidMonth = (month) =>
  typeof month === 'string' &&
  /^\d{4}-(0[1-9]|1[0-2])$/.test(month);

// Get the next month's starting date in UTC.
const getNextMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);

  return new Date(Date.UTC(year, monthNumber, 1));
};

// Calculate the budget warning level.
const getBudgetWarning = (percentageUsed) => {
  if (percentageUsed >= 100) return '100%+';
  if (percentageUsed >= 90) return '90%';
  if (percentageUsed >= 75) return '75%';
  if (percentageUsed >= 50) return '50%';

  return null;
};

// GET all budgets with actual spending and remaining balance.
export const getBudgets = async (req, res) => {
  const userId = req.user._id;

  const budgets = await Budget.find({
    user: userId
  }).sort({ month: -1, category: 1 }).lean();

  if (budgets.length === 0) {
    return res.json([]);
  }

  // Find the date range covering all saved budgets.
  const months = budgets.map((budget) => budget.month).sort();

  const startDate = new Date(`${months[0]}-01T00:00:00.000Z`);
  const endDate = getNextMonth(months[months.length - 1]);

  // Calculate expenses grouped by month and category.
  const expenses = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        type: 'Expense',
        date: {
          $gte: startDate,
          $lt: endDate
        }
      }
    },
    {
      $group: {
        _id: {
          month: {
            $dateToString: {
              format: '%Y-%m',
              date: '$date',
              timezone: 'UTC'
            }
          },
          category: '$category'
        },
        total: {
          $sum: '$amount'
        }
      }
    }
  ]);

  // Store expense totals for efficient lookup.
  const categoryTotals = new Map();
  const monthlyTotals = new Map();

  for (const expense of expenses) {
    const month = expense._id.month;
    const category = expense._id.category;

    categoryTotals.set(
      `${month}|${category}`,
      expense.total
    );

    monthlyTotals.set(
      month,
      (monthlyTotals.get(month) || 0) + expense.total
    );
  }

  // Add spending information to every budget.
  const result = budgets.map((budget) => {
    const spent =
      budget.category === 'Overall'
        ? monthlyTotals.get(budget.month) || 0
        : categoryTotals.get(
            `${budget.month}|${budget.category}`
          ) || 0;

    const percentageUsed =
      budget.amount > 0
        ? Math.round((spent / budget.amount) * 10000) / 100
        : 0;

    const remaining =
      Math.round((budget.amount - spent) * 100) / 100;

    return {
      ...budget,
      spent,
      remaining,
      percentageUsed,
      warning: getBudgetWarning(percentageUsed)
    };
  });

  res.json(result);
};

// CREATE or UPDATE a monthly budget.
export const upsertBudget = async (req, res) => {
  const { amount, month } = req.body;
  const category = req.body.category?.trim() || 'Overall';

  // Validate amount.
  if (
    amount === undefined ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0
  ) {
    return res.status(400).json({
      message: 'Budget amount must be greater than zero'
    });
  }

  // Validate month.
  if (!isValidMonth(month)) {
    return res.status(400).json({
      message: 'Invalid month. Use YYYY-MM format.'
    });
  }

  // Validate category.
  if (
    typeof category !== 'string' ||
    category.length > 60
  ) {
    return res.status(400).json({
      message: 'Invalid budget category'
    });
  }

  const budget = await Budget.findOneAndUpdate(
    {
      user: req.user._id,
      month,
      category
    },
    {
      $set: {
        amount: Number(amount)
      },
      $setOnInsert: {
        user: req.user._id,
        month,
        category
      }
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true
    }
  );

  res.status(200).json(budget);
};

// DELETE a budget.
export const deleteBudget = async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!budget) {
    return res.status(404).json({
      message: 'Budget not found'
    });
  }

  res.json({
    message: 'Budget deleted'
  });
};
