
import { Transaction, Budget } from '../models/index.js';

// Returns the date obtained by subtracting calendar months without
// accidentally overflowing dates such as March 31 -> December 31.
const subtractMonths = (date, months) => {
  const result = new Date(date);
  const day = result.getUTCDate();

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() - months);

  const lastDay = new Date(
    Date.UTC(
      result.getUTCFullYear(),
      result.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  result.setUTCDate(Math.min(day, lastDay));
  return result;
};

export const getDashboard = async (req, res) => {
  const now = new Date();

  // Start and end of the current month (UTC).
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );

  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  const month = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, '0')}`;

  const [totals, recent, budget, monthlyExpense] = await Promise.all([
    // Lifetime income and expenses.
    Transaction.aggregate([
      {
        $match: {
          user: req.user._id
        }
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]),

    // Latest 8 transactions.
    Transaction.find({ user: req.user._id })
      .populate('account', 'name type')
      .sort({ date: -1, _id: -1 })
      .limit(8)
      .lean(),

    // Overall budget for the current month.
    Budget.findOne({
      user: req.user._id,
      month,
      category: 'Overall'
    }).lean(),

    // Expenses during the current month only.
    Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'Expense',
          date: {
            $gte: monthStart,
            $lt: nextMonthStart
          }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ])
  ]);

  const income =
    totals.find((item) => item._id === 'Income')?.total || 0;

  const expenses =
    totals.find((item) => item._id === 'Expense')?.total || 0;

  const spent = monthlyExpense[0]?.total || 0;
  const monthlyBudget = budget?.amount || 0;

  const budgetUsed = monthlyBudget
    ? (spent / monthlyBudget) * 100
    : 0;

  return res.json({
    income,
    expenses,
    balance: income - expenses,

    monthlyBudget,
    monthlySpent: spent,
    remainingBudget: monthlyBudget - spent,
    budgetUsed,

    recent
  });
};

export const getAnalytics = async (req, res) => {
  const now = new Date();
  const range = req.query.range || 'month';

  // Calculate the selected analytics period.
  let from;
  let trendFormat;

  switch (range) {
    case 'week': {
      from = new Date(now);
      from.setUTCHours(0, 0, 0, 0);
      from.setUTCDate(from.getUTCDate() - 6);

      trendFormat = '%Y-%m-%d';
      break;
    }

    case 'month': {
      from = subtractMonths(now, 1);

      trendFormat = '%Y-%m-%d';
      break;
    }

    case '3months': {
      from = subtractMonths(now, 3);

      trendFormat = '%Y-%m';
      break;
    }

    case 'year': {
      from = new Date(now);
      from.setUTCFullYear(from.getUTCFullYear() - 1);

      trendFormat = '%Y-%m';
      break;
    }

    default: {
      return res.status(400).json({
        message: 'Invalid range. Use week, month, 3months or year.'
      });
    }
  }

  const match = {
    user: req.user._id,
    date: {
      $gte: from,
      $lte: now
    }
  };

  const [totals, categories, trends] = await Promise.all([
    // Total income and expenses for the selected period.
    Transaction.aggregate([
      {
        $match: match
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]),

    // Expense breakdown by category.
    Transaction.aggregate([
      {
        $match: {
          ...match,
          type: 'Expense'
        }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' }
        }
      },
      {
        $sort: { total: -1 }
      }
    ]),

    // Income and expenses over time.
    Transaction.aggregate([
      {
        $match: match
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: trendFormat,
              date: '$date',
              timezone: 'UTC'
            }
          },

          income: {
            $sum: {
              $cond: [
                { $eq: ['$type', 'Income'] },
                '$amount',
                0
              ]
            }
          },

          expenses: {
            $sum: {
              $cond: [
                { $eq: ['$type', 'Expense'] },
                '$amount',
                0
              ]
            }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ])
  ]);

  const income =
    totals.find((item) => item._id === 'Income')?.total || 0;

  const expenses =
    totals.find((item) => item._id === 'Expense')?.total || 0;

  return res.json({
    range,

    income,
    expenses,
    savings: income - expenses,

    categories: categories.map((item) => ({
      name: item._id,
      value: item.total
    })),

    trends: trends.map((item) => ({
      date: item._id,
      income: item.income,
      expenses: item.expenses
    }))
  });
};
